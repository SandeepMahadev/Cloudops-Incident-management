import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    monitorId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    status: { type: String, enum: ["up", "down"], required: true },
    statusCode: { type: Number, default: null },
    latencyMs: { type: Number, default: null },
    checkedAt: { type: Date, required: true },
    message: { type: String, default: "" },
  },
  { timestamps: true },
);
export default mongoose.model("Monitor", schema);
