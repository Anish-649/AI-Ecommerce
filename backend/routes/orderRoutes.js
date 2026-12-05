import express from "express";
import { createOrder, verifyPayment,cancelOrder, } from "../controllers/orderController.js";


const router = express.Router();

router.post("/create", createOrder);
router.post("/verify", verifyPayment);
router.post("/cancel", cancelOrder);

export default router;