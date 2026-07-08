import mongoose from 'mongoose';

const ecoProblemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    photo: { type: String, required: true }, // data URL of the reported problem
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    status: { type: String, enum: ['open', 'in_progress', 'resolved'], default: 'open' },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvePhoto: { type: String, default: '' }, // proof of resolution — mandatory to resolve
  },
  { timestamps: true }
);

export default mongoose.model('EcoProblem', ecoProblemSchema);
