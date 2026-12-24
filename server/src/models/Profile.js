import mongoose from 'mongoose';

const profileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    avatar: {
      type: String,
      default: '',
    },
    major: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Student',
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'light',
    },
    preferences: {
      aiTone: {
        type: String,
        enum: ['academic', 'concise', 'detailed'],
        default: 'academic',
      },
      autoSaveIntervalMs: {
        type: Number,
        default: 1500,
        min: 500,
        max: 30000,
      },
      defaultView: {
        type: String,
        enum: ['grid', 'list'],
        default: 'grid',
      },
      emailNotifications: {
        type: Boolean,
        default: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

export const Profile = mongoose.model('Profile', profileSchema);
export default Profile;
