import mongoose from 'mongoose';

const noteVersionSchema = new mongoose.Schema(
  {
    pageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NotePage',
      required: true,
      index: true,
    },
    noteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Note',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    versionNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    pageTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    changeSummary: {
      type: String,
      trim: true,
      maxlength: 200,
      default: 'Autosave snapshot',
    },
    source: {
      type: String,
      enum: ['manual', 'autosave', 'ai_edit', 'restore'],
      default: 'autosave',
    },
  },
  {
    timestamps: true,
  }
);

noteVersionSchema.index({ pageId: 1, versionNumber: -1 }, { unique: true });
noteVersionSchema.index({ userId: 1, noteId: 1, createdAt: -1 });

export const NoteVersion = mongoose.model('NoteVersion', noteVersionSchema);
export default NoteVersion;
