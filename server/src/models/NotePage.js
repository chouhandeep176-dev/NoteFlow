import crypto from 'crypto';
import mongoose from 'mongoose';

const DEFAULT_TIPTAP_DOC = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

const notePageSchema = new mongoose.Schema(
  {
    pageId: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomUUID(),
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
    pageTitle: {
      type: String,
      required: [true, 'Page title is required'],
      trim: true,
      maxlength: 200,
      default: 'Untitled Page',
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: () => structuredClone(DEFAULT_TIPTAP_DOC),
      validate: {
        validator: (val) => val && typeof val === 'object' && val.type === 'doc',
        message: 'Content must be a valid TipTap JSON document with type "doc".',
      },
    },
    plainText: {
      type: String,
      default: '',
    },
    wordCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    pageOrder: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    lastAutosavedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

notePageSchema.index({ noteId: 1, pageOrder: 1 });
notePageSchema.index({ userId: 1, noteId: 1 });
notePageSchema.index({ userId: 1, pageTitle: 'text', plainText: 'text' });

export const NotePage = mongoose.model('NotePage', notePageSchema);
export default NotePage;
