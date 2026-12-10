const mongoose = require('mongoose');

const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200, default: 'Untitled document' },
    // TipTap / ProseMirror JSON document
    content: { type: mongoose.Schema.Types.Mixed, required: true, default: () => ({ ...EMPTY_DOC }) },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, minimize: false }
);

// "My documents" list: owner filter, newest-updated first
documentSchema.index({ owner: 1, updatedAt: -1 });

module.exports = mongoose.model('Document', documentSchema);
module.exports.EMPTY_DOC = EMPTY_DOC;
