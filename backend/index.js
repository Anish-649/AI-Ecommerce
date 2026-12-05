import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import upsellRoutes from "./routes/upsellRoute.js";
import orderRoutes from "./routes/orderRoutes.js";
import auditRoutes from "./routes/auditRoutes.js";
import assistantRoutes from "./routes/assistantRoutes.js";
import debugRoutes from "./routes/debugRoutes.js";
import { startOrderExpiryJob } from "./services/orderExpiry.js";

dotenv.config();

const app = express();



app.use(cors());
app.use(express.json());

app.use("/api/products", productRoutes);
app.use("/api/upsell", upsellRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/audit", auditRoutes);
app.get("/api/test", (req, res) => {
    console.log("TEST ROUTE HIT");
    res.send("Correct backend");
});

app.use("/api/assistant", assistantRoutes);
if (process.env.NODE_ENV !== "production") {
    app.use("/api/debug", debugRoutes);
}

const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
    res.send("Backend is working");
});

async function startServer() {
    try {
        await connectDB();

        startOrderExpiryJob();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
}

startServer();