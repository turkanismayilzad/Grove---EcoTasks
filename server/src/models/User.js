import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    // Unique when present; sparse so accounts created before email became mandatory still load.
    email: { type: String, trim: true, lowercase: true, index: { unique: true, sparse: true } },
    phone: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    // Password recovery via email OTP
    resetOtpHash: { type: String, default: null },
    resetOtpExpires: { type: Date, default: null },
    resetOtpAttempts: { type: Number, default: 0 },
    bio: { type: String, default: '' },
    avatar: { type: String, default: '' }, // data URL or empty
    points: { type: Number, default: 0 }, // ⭐ xal — public, leaderboard
    coins: { type: Number, default: 0 }, // 🪙 coin — private, for wheel
    isPrivate: { type: Boolean, default: false },
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    followRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    problemsSolved: { type: Number, default: 0 },
    tasksCompleted: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Tier derived from points
userSchema.methods.tier = function () {
  const p = this.points;
  if (p >= 5000) return 'Əfsanə';
  if (p >= 2000) return 'Ekspert';
  if (p >= 500) return 'Aktiv';
  if (p >= 100) return 'Könüllü';
  return 'Yeni';
};

userSchema.methods.publicProfile = function (viewerCanSee = true) {
  return {
    id: this._id,
    username: this.username,
    bio: this.bio,
    avatar: this.avatar,
    points: this.points,
    tier: this.tier(),
    isPrivate: this.isPrivate,
    problemsSolved: this.problemsSolved,
    tasksCompleted: this.tasksCompleted,
    followerCount: this.followers.length,
    followingCount: this.following.length,
    canSee: viewerCanSee, // whether viewer may see this user's posts
  };
};

export default mongoose.model('User', userSchema);
