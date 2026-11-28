import AuditLog from "../models/AuditLog.js";

// POST /api/audit/log
// Generic logging endpoint — used by the frontend for events the
// backend never sees on its own, like the user closing the Razorpay
// popup or a card being declined at checkout.
const logEvent = async (req, res) => {
  try {

    const { action, input, decision, reason, constraints, result } = req.body;

    if (!action || !result) {
      return res.status(400).json({
        logged: false,
        message: "action and result are required",
      });
    }

    const entry = await AuditLog.create({
      action,
      input,
      decision,
      reason,
      constraints,
      result,
    });

    return res.status(200).json({
      logged: true,
      id: entry._id,
    });

  } catch (error) {

    console.log("Audit log write failed:", error);

    return res.status(500).json({
      logged: false,
    });

  }
};


// GET /api/audit
// Returns the most recent entries, newest first — this is what
// powers the /agent-log page.
const getLogs = async (req, res) => {
  try {

    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(200);

    return res.status(200).json(logs);

  } catch (error) {

    console.log("Failed to fetch audit logs:", error);

    return res.status(500).json({
      message: "Failed to fetch logs",
    });

  }
};


export { logEvent, getLogs };