import mongoose from 'mongoose';

const prizeRedemptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    wheel: { type: String, required: true }, // yasil | mavi | qizil
    prize: { type: String, required: true },
    coinCost: { type: Number, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('PrizeRedemption', prizeRedemptionSchema);
