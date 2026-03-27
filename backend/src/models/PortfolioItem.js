import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, uppercase: true, trim: true },
    action: { type: String, enum: ["BUY", "SELL", "HOLD"], default: "BUY" },
    entryPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    totalAmount: { type: Number, required: true, min: 0 },
    nextDayPredictedPrice: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("PortfolioItem", schema);