import crypto from 'crypto';
import mongoose from 'mongoose';

const notePageRefSchema = new mongoose.Schema(
  {
    pageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NotePage',
      required: true,
    },
    order: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const noteSchema = new mongoose.Schema(
  {
    noteId: {
      type: String,
      required: true,
      unique: true,
      default: () => crypto.randomUUID(),
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    notebookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Notebook',
      required: true,
      index: true,
    },
    noteTitle: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      maxlength: 200,
      default: 'Untitled Note',
    },
    notePagesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    pages: {
      type: [notePageRefSchema],
      default: [],
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
    isPinned: {
      type: Boolean,
      default: false,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
      set: (tags) =>
        Array.isArray(tags)
          ? [...new Set(tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))]
          : [],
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

// Keep pages sorted by order and notePagesCount accurate
noteSchema.pre('save', function syncPagesMeta(next) {
  if (Array.isArray(this.pages)) {
    this.pages.sort((a, b) => a.order - b.order);
    this.notePagesCount = this.pages.length;
  } else {
    this.notePagesCount = 0;
  }
  next();
});

noteSchema.index({ userId: 1, isDeleted: 1, isArchived: 1, isPinned: -1, updatedAt: -1 });
noteSchema.index({ userId: 1, notebookId: 1, isDeleted: 1 });
noteSchema.index({ userId: 1, tags: 1 });
noteSchema.index({ userId: 1, noteTitle: 'text' });

export const Note = mongoose.model('Note', noteSchema);
export default Note;
