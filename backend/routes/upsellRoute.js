import express from "express";
import { getUpsell } from "../controllers/upsellController.js";

const router = express.Router();

router.post("/", getUpsell);
// router.get("/", getUpsell);

export default router;