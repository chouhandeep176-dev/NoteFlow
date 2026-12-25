import mongoose from 'mongoose';

const notebookSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Notebook title is required'],
      trim: true,
      maxlength: 120,
    },
    courseCode: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    icon: {
      type: String,
      trim: true,
      default: 'book-open',
    },
    color: {
      type: String,
      trim: true,
      default: '#8BD7D1',
    },
    isPinned: {
      type: Boolean,
      default: false,
      index: true,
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
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notebookSchema.index({ userId: 1, isDeleted: 1, isArchived: 1, isPinned: -1, updatedAt: -1 });
notebookSchema.index({ userId: 1, title: 'text', description: 'text' });

export const Notebook = mongoose.model('Notebook', notebookSchema);
export default Notebook;
