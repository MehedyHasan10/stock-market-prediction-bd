import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, uppercase: true, trim: true },
    marketDate: { type: String, required: true },
    signal: { type: String, enum: ["BUY", "HOLD", "SELL"], default: "HOLD" },
    confidence: { type: Number, default: 0 },
    targetMin: { type: Number, default: 0 },
    targetMax: { type: Number, default: 0 },
    model: { type: String, default: "prophet+xgboost" },
    summary: { type: String, default: "" },
    volumeStrength: { type: String, default: "Normal" },
  },
  { timestamps: true }
);

schema.index({ symbol: 1, marketDate: 1 }, { unique: true });

export default mongoose.model("Prediction", schema);