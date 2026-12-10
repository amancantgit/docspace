const Document = require('../models/Document');
const DocumentShare = require('../models/DocumentShare');
const User = require('../models/User');
const v = require('../validators');
const { requireAccess } = require('../services/access');
const { importFile } = require('../services/importer');
const { HttpError, asyncHandler } = require('../utils/errors');

const ownerFields = 'name email';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const summary = (doc, role, permission) => ({
  id: doc._id.toString(),
  title: doc.title,
  owner: doc.owner?.name ? { id: doc.owner._id.toString(), name: doc.owner.name, email: doc.owner.email } : { id: doc.owner.toString() },
  role, // owner | editor | viewer
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
  ...(permission ? { permission } : {}),
});

const full = (doc, role) => ({ ...summary(doc, role), content: doc.content });

exports.create = asyncHandler(async (req, res) => {
  const body = v.createDoc.parse(req.body ?? {});
  const doc = await Document.create({ ...body, owner: req.user._id });
  await doc.populate('owner', ownerFields);
  res.status(201).json({ document: full(doc, 'owner') });
});

exports.importDoc = asyncHandler(async (req, res) => {
  const { title, content } = importFile(req.file);
  const doc = await Document.create({ title, content, owner: req.user._id });
  await doc.populate('owner', ownerFields);
  res.status(201).json({ document: full(doc, 'owner') });
});

// Query: ?q=text  &page=1 &limit=50
const paging = (req) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 50, 1), 100);
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  return { limit, skip: (page - 1) * limit, page };
};
const titleFilter = (q) => (q ? { title: { $regex: esc(String(q).slice(0, 100)), $options: 'i' } } : {});

async function listOwned(req) {
  const { limit, skip } = paging(req);
  const docs = await Document.find({ owner: req.user._id, ...titleFilter(req.query.q) })
    .select('-content').sort({ updatedAt: -1 }).skip(skip).limit(limit).populate('owner', ownerFields);
  return docs.map((d) => summary(d, 'owner'));
}

async function listShared(req) {
  const { limit, skip } = paging(req);
  const shares = await DocumentShare.find({ sharedWith: req.user._id }).sort({ updatedAt: -1 });
  const permByDoc = new Map(shares.map((s) => [s.document.toString(), s.permission]));
  const docs = await Document.find({ _id: { $in: [...permByDoc.keys()] }, ...titleFilter(req.query.q) })
    .select('-content').sort({ updatedAt: -1 }).skip(skip).limit(limit).populate('owner', ownerFields);
  return docs.map((d) => summary(d, permByDoc.get(d._id.toString()), permByDoc.get(d._id.toString())));
}

exports.listOwned = asyncHandler(async (req, res) => res.json({ documents: await listOwned(req) }));
exports.listShared = asyncHandler(async (req, res) => res.json({ documents: await listShared(req) }));

exports.search = asyncHandler(async (req, res) => {
  if (!String(req.query.q || '').trim()) return res.json({ documents: [] });
  const [owned, shared] = await Promise.all([listOwned(req), listShared(req)]);
  const documents = [...owned, ...shared].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  res.json({ documents });
});

exports.get = asyncHandler(async (req, res) => {
  const { doc, role } = await requireAccess(req.params.id, req.user, 'viewer');
  await doc.populate('owner', ownerFields);
  res.json({ document: full(doc, role) });
});

exports.update = asyncHandler(async (req, res) => {
  const body = v.updateDoc.parse(req.body ?? {});
  const { doc, role } = await requireAccess(req.params.id, req.user, 'editor');
  if (body.title !== undefined) doc.title = body.title;
  if (body.content !== undefined) { doc.content = body.content; doc.markModified('content'); }
  await doc.save();
  await doc.populate('owner', ownerFields);
  // Return metadata only; the client already has the content it just sent.
  res.json({ document: summary(doc, role) });
});

exports.remove = asyncHandler(async (req, res) => {
  const { doc } = await requireAccess(req.params.id, req.user, 'owner');
  await Promise.all([DocumentShare.deleteMany({ document: doc._id }), doc.deleteOne()]);
  res.json({ ok: true });
});

// ---- sharing (owner only) ----
const shareDto = (s, user) => ({
  id: s._id.toString(),
  permission: s.permission,
  createdAt: s.createdAt,
  user: { id: user._id.toString(), name: user.name, email: user.email },
});

exports.listShares = asyncHandler(async (req, res) => {
  // Any collaborator may see who has access; only the owner may change it.
  const { doc } = await requireAccess(req.params.id, req.user, 'viewer');
  const shares = await DocumentShare.find({ document: doc._id }).populate('sharedWith', ownerFields).sort({ createdAt: 1 });
  const owner = await User.findById(doc.owner);
  res.json({
    owner: { id: owner._id.toString(), name: owner.name, email: owner.email },
    shares: shares.map((s) => shareDto(s, s.sharedWith)),
  });
});

exports.createShare = asyncHandler(async (req, res) => {
  const { email, permission } = v.createShare.parse(req.body);
  const { doc } = await requireAccess(req.params.id, req.user, 'owner');
  const target = await User.findOne({ email });
  if (!target) throw new HttpError(404, 'No registered user with that email');
  if (target._id.equals(req.user._id)) throw new HttpError(400, 'You already own this document');
  if (await DocumentShare.exists({ document: doc._id, sharedWith: target._id })) {
    throw new HttpError(409, 'This document is already shared with that user');
  }
  const share = await DocumentShare.create({ document: doc._id, owner: req.user._id, sharedWith: target._id, permission });
  res.status(201).json({ share: shareDto(share, target) });
});

exports.updateShare = asyncHandler(async (req, res) => {
  const { permission } = v.updateShare.parse(req.body);
  const { doc } = await requireAccess(req.params.id, req.user, 'owner');
  const share = await DocumentShare.findOneAndUpdate({ _id: req.params.shareId, document: doc._id }, { permission }, { returnDocument: 'after' }).populate('sharedWith', ownerFields);
  if (!share) throw new HttpError(404, 'Share not found');
  res.json({ share: shareDto(share, share.sharedWith) });
});

exports.deleteShare = asyncHandler(async (req, res) => {
  const { doc } = await requireAccess(req.params.id, req.user, 'owner');
  const share = await DocumentShare.findOneAndDelete({ _id: req.params.shareId, document: doc._id });
  if (!share) throw new HttpError(404, 'Share not found');
  res.json({ ok: true });
});
