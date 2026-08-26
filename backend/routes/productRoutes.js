import express from "express";
import {
    getProducts,
    createProduct,
    updateProduct,
    createManyProducts,
} from "../controllers/productController.js";

const router = express.Router();

router.get("/", getProducts);

router.post("/", createProduct);

router.post("/many", createManyProducts);

router.put("/:id", updateProduct);

export default router;