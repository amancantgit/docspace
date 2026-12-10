const Document = require('../models/Document');
const DocumentShare = require('../models/DocumentShare');
const { HttpError } = require('../utils/errors');

const RANK = { viewer: 1, editor: 2, owner: 3 };

/**
 * Resolves the caller's role on a document: 'owner' | 'editor' | 'viewer'.
 * Throws 404 when the doc doesn't exist OR the caller has no access (never reveals existence),
 * and 403 when access exists but is below `min`.
 */
async function requireAccess(docId, user, min = 'viewer', { select } = {}) {
  const doc = await Document.findById(docId).select(select);
  if (!doc) throw new HttpError(404, 'Document not found');

  let role = null;
  let share = null;
  if (doc.owner.equals(user._id)) role = 'owner';
  else {
    share = await DocumentShare.findOne({ document: doc._id, sharedWith: user._id });
    if (share) role = share.permission;
  }
  if (!role) throw new HttpError(404, 'Document not found');
  if (RANK[role] < RANK[min]) {
    throw new HttpError(403, min === 'owner' ? 'Only the owner can do this' : 'You have view-only access to this document');
  }
  return { doc, role, share };
}

module.exports = { requireAccess };
