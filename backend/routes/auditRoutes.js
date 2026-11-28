import express from "express";
import { logEvent, getLogs } from "../controllers/auditController.js";

const router = express.Router();

router.post("/log", logEvent);
router.get("/", getLogs);

export default router;