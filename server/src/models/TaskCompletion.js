import mongoose from 'mongoose';

const taskCompletionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    taskId: { type: String, required: true },
    day: { type: String, required: true }, // YYYY-MM-DD, one completion per task per day
    photo: { type: String, required: true }, // data URL — proof required
    points: { type: Number, required: true },
    coins: { type: Number, required: true },
  },
  { timestamps: true }
);

// A user can complete a given task only once per day
taskCompletionSchema.index({ user: 1, taskId: 1, day: 1 }, { unique: true });

export default mongoose.model('TaskCompletion', taskCompletionSchema);
