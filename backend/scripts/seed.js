// Idempotent, non-destructive: only creates demo users/doc if missing. Never deletes anything.
const bcrypt = require('bcryptjs');
const config = require('../src/config');
const { connectDatabase } = require('../src/config/database');
const User = require('../src/models/User');
const Document = require('../src/models/Document');
const DocumentShare = require('../src/models/DocumentShare');

const DEMO_PASSWORD = 'DocSpace#Demo2026';
const users = [
  { name: 'Aman Demo', email: 'aman.demo@example.com' },
  { name: 'Sarah Demo', email: 'sarah.demo@example.com' },
];

(async () => {
  await connectDatabase(config.mongoUri);
  const created = [];
  for (const u of users) {
    let doc = await User.findOne({ email: u.email });
    if (!doc) doc = await User.create({ ...u, passwordHash: await bcrypt.hash(DEMO_PASSWORD, 10) });
    created.push(doc);
  }
  const [aman, sarah] = created;
  let welcome = await Document.findOne({ owner: aman._id, title: 'Welcome to DocSpace' });
  if (!welcome) {
    const p = (t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] });
    welcome = await Document.create({
      title: 'Welcome to DocSpace',
      owner: aman._id,
      content: {
        type: 'doc',
        content: [
          { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Welcome to DocSpace' }] },
          { type: 'paragraph', content: [{ type: 'text', text: 'This is a ' }, { type: 'text', text: 'shared demo document', marks: [{ type: 'bold' }] }, { type: 'text', text: '. Sarah has viewer access.' }] },
          { type: 'bulletList', content: [p('Rich text editing'), p('Autosave'), p('Sharing with permissions')].map((x) => ({ type: 'listItem', content: [x] })) },
        ],
      },
    });
  }
  await DocumentShare.updateOne(
    { document: welcome._id, sharedWith: sarah._id },
    { $setOnInsert: { owner: aman._id, permission: 'viewer' } },
    { upsert: true }
  );
  console.log('Seed complete. Demo accounts:');
  users.forEach((u) => console.log(`  ${u.email}  /  ${DEMO_PASSWORD}`));
  process.exit(0);
})().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
