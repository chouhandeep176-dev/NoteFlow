import mongoose from 'mongoose';

const oauthAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ['google', 'github', 'microsoft'],
      required: true,
    },
    providerUserId: {
      type: String,
      required: true,
      trim: true,
    },
    providerEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    profileSnapshot: {
      name: { type: String, default: '' },
      avatarUrl: { type: String, default: '' },
    },
    connectedAt: {
      type: Date,
      default: Date.now,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

oauthAccountSchema.index({ provider: 1, providerUserId: 1 }, { unique: true });
oauthAccountSchema.index({ userId: 1, provider: 1 });

export const OAuthAccount = mongoose.model('OAuthAccount', oauthAccountSchema);
export default OAuthAccount;
