import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, default: '' },
    image: { type: String, default: '' }, // optional data URL
    leaves: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // 🍃 likes
    comments: [commentSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Post', postSchema);
