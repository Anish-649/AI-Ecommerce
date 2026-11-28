import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true, // "upsell" | "payment"
    },

    input: {
      type: mongoose.Schema.Types.Mixed,
    },

    decision: {
      type: mongoose.Schema.Types.Mixed,
    },

    reason: {
      type: String,
    },

    constraints: {
      type: mongoose.Schema.Types.Mixed,
    },

    result: {
      type: String,
      required: true, // "shown" | "no_suggestion" | "order_created" | "success" | "failed" | "cancelled"
    },
  },
  { timestamps: true }
);

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;