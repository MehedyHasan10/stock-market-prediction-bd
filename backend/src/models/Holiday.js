import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    year: { type: Number, required: true, index: true },
    holidayName: { type: String, required: true },
    holidayDate: { type: String, required: true, index: true }, // YYYY-MM-DD
    day: { type: String, default: "" },
    rawDateText: { type: String, default: "" },
    noOfDays: { type: String, default: "" },
  },
  { timestamps: true }
);

schema.index({ holidayDate: 1 }, { unique: true });

export default mongoose.model("Holiday", schema);