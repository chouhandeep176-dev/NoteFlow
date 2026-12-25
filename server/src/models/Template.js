import mongoose from 'mongoose';

const templateSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Template title is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    category: {
      type: String,
      trim: true,
      default: 'Custom',
      maxlength: 40,
    },
    description: {
      type: String,
      required: [true, 'Template description is required'],
      trim: true,
      maxlength: 400,
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
      validate: {
        validator: (val) => val && typeof val === 'object' && val.type === 'doc',
        message: 'Template content must be a valid TipTap JSON document.',
      },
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

templateSchema.index({ userId: 1, isDeleted: 1, createdAt: -1 });

export const Template = mongoose.model('Template', templateSchema);
export default Template;
