
import express from "express";
import { chatWithAssistant } from "../controllers/assistantController.js";

const router = express.Router();

router.use((req, res, next) => {
    console.log("ASSISTANT ROUTE HIT:", req.method, req.originalUrl);
    next();
});

router.post("/chat", chatWithAssistant);

export default router;
