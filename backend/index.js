import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import upsellRoutes from "./routes/upsellRoute.js";
import orderRoutes from "./routes/orderRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";

dotenv.config();

const app = express();

connectDB();

app.use(cors());
app.use(express.json());

app.use("/api/products", productRoutes);
app.use("/api/upsell", upsellRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/audit", auditRoutes);

const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
    res.send("Backend is working");
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});