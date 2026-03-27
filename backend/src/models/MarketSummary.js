import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    marketDate: { type: String, required: true, unique: true },
    indices: {
      DSEX: { type: Number, default: 0 },
      DSES: { type: Number, default: 0 },
      DS30: { type: Number, default: 0 },
    },
    totalTrade: { type: Number, default: 0 },
    totalVolume: { type: Number, default: 0 },
    totalValueMn: { type: Number, default: 0 },
    issuesAdvanced: { type: Number, default: 0 },
    issuesDeclined: { type: Number, default: 0 },
    issuesUnchanged: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("MarketSummary", schema);