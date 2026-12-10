const mongoose = require('mongoose');

const shareSchema = new mongoose.Schema(
  {
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sharedWith: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    permission: { type: String, enum: ['editor', 'viewer'], required: true },
  },
  { timestamps: true }
);

// One share per (document, recipient); also serves "who has access to doc X" and access checks.
shareSchema.index({ document: 1, sharedWith: 1 }, { unique: true });
// "Shared with me" list
shareSchema.index({ sharedWith: 1, updatedAt: -1 });

module.exports = mongoose.model('DocumentShare', shareSchema);
