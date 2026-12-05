import express from "express";
import Product from "../models/Product.js";

const router = express.Router();

// GET all products from MongoDB
router.get("/products", async (req, res) => {
    try {
        const products = await Product.find({}).lean();

        res.status(200).json({
            success: true,
            count: products.length,
            products
        });

    } catch (error) {
        console.error("Failed to fetch products:", error);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve products"
        });
    }
});

export default router;