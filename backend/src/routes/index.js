const router = require('express').Router();
const auth = require('../controllers/auth');
const docs = require('../controllers/documents');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.get('/auth/me', authenticate, auth.me);

router.use('/documents', authenticate);
router.post('/documents', docs.create);
router.get('/documents', docs.listOwned);
// static paths must be declared before "/:id"
router.post('/documents/import', upload, docs.importDoc);
router.get('/documents/search', docs.search);
router.get('/documents/shared', docs.listShared);
router.get('/documents/:id', docs.get);
router.patch('/documents/:id', docs.update);
router.delete('/documents/:id', docs.remove);

router.get('/documents/:id/shares', docs.listShares);
router.post('/documents/:id/share', docs.createShare);
router.patch('/documents/:id/shares/:shareId', docs.updateShare);
router.delete('/documents/:id/shares/:shareId', docs.deleteShare);

module.exports = router;
