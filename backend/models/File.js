const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  filename: { type: String, required: true },
  content: { type: String, required: true },
  // Optional metadata added for the redesigned UI. Older documents remain valid
  // and are normalized by serializeFile() in server.js.
  language: { type: String },
  description: { type: String, default: '' },
  tags: { type: [String], default: [] },
  favorite: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date }
});

module.exports = mongoose.model('File', fileSchema);
