import mongoose from "mongoose";
import { categories, priorities, statuses } from "../utils/incident.js";

const activity = new mongoose.Schema(
  {
    actor: { type: String, required: true },
    action: { type: String, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 2000 },
    priority: { type: String, enum: priorities, required: true },
    category: { type: String, enum: categories, required: true },
    status: { type: String, enum: statuses, default: "Open" },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolvedAt: { type: Date, default: null },
    monitorId: { type: String, default: null },
    active: { type: Boolean, default: true },
    activity: [activity],
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index({ status: 1, priority: 1, createdAt: -1 });
schema.index(
  { monitorId: 1 },
  {
    unique: true,
    partialFilterExpression: { monitorId: { $type: "string" }, active: true },
  },
);
export default mongoose.model("Incident", schema);
