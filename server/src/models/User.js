import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      select: false,
      default: null,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    major: {
      type: String,
      default: 'Student',
      trim: true,
      maxlength: 100,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
      default: null,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
      default: null,
    },
    refreshTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    authProviders: {
      type: [String],
      enum: ['local', 'google', 'github', 'microsoft'],
      default: ['local'],
    },
    oauthProviders: {
      google: { id: { type: String, default: null } },
      github: { id: { type: String, default: null } },
      microsoft: { id: { type: String, default: null } },
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ createdAt: -1 });

userSchema.methods.comparePassword = async function comparePassword(plainText) {
  if (!this.passwordHash) return false;
  return bcrypt.compare(plainText, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    avatarUrl: this.avatarUrl,
    major: this.major,
    isEmailVerified: this.isEmailVerified,
    authProviders: this.authProviders,
    connectedProviders: {
      google: Boolean(this.oauthProviders?.google?.id),
      github: Boolean(this.oauthProviders?.github?.id),
      microsoft: Boolean(this.oauthProviders?.microsoft?.id),
    },
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
export default User;
