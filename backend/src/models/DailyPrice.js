import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, uppercase: true, trim: true },
    marketDate: { type: String, required: true },
    ltp: { type: Number, default: 0 },
    open: { type: Number, default: 0 },
    high: { type: Number, default: 0 },
    low: { type: Number, default: 0 },
    close: { type: Number, default: 0 },
    ycp: { type: Number, default: 0 },
    change: { type: Number, default: 0 },
    changePercent: { type: Number, default: 0 },
    trade: { type: Number, default: 0 },
    valueMn: { type: Number, default: 0 },
    volume: { type: Number, default: 0 },
  },
  { timestamps: true }
);

schema.index({ symbol: 1, marketDate: 1 }, { unique: true });

export default mongoose.model("DailyPrice", schema);