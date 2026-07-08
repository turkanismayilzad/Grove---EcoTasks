import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // recipient
    type: {
      type: String,
      enum: ['follow_request', 'new_follower', 'problem_claimed', 'problem_resolved', 'leaf', 'comment'],
      required: true,
    },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    message: { type: String, default: '' },
    relatedId: { type: mongoose.Schema.Types.ObjectId, default: null }, // problem/post/user id
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
