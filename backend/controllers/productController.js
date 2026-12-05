import searchProductsInCatalog from "../services/productSearchService.js";
import Product from "../models/Product.js";

// Get all products
async function getProducts(req, res) {
    try {
        const products = await Product.find();

        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({
            message: "Failed to get products",
            error: error.message,
        });
    }
}

// Create product
async function createProduct(req, res) {
    try {
        const product = await Product.create(req.body);

        res.status(201).json(product);
    } catch (error) {
        res.status(500).json({
            message: "Failed to create product",
        });
    }
}

// Create multiple products
async function createManyProducts(req, res) {
    try {
        const products = await Product.insertMany(req.body);

        res.status(201).json(products);
    } catch (error) {
        res.status(500).json({
            message: "Failed to add products",
            error: error.message,
        });
    }
}

// Update product
async function updateProduct(req, res) {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
            }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found",
            });
        }

        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({
            message: "Failed to update product",
            error: error.message,
        });
    }
}

// Get product by ID
const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found",
            });
        }

        res.status(200).json(product);
    } catch (error) {
        console.log("Failed to get product:", error);

        res.status(500).json({
            message: "Failed to get product",
        });
    }
};

// Search products
const searchProducts = async (req, res) => {
    try {
        const {
            q,
            category,
            minPrice,
            maxPrice,
            inStock,
            limit = 20
        } = req.query;

        if (!q || typeof q !== "string" || !q.trim()) {
            return res.status(400).json({
                message: "Search query is required"
            });
        }

        if (q.trim().length > 100) {
            return res.status(400).json({
                message: "Search query is too long"
            });
        }

        const min = minPrice === undefined ? undefined : Number(minPrice);
        const max = maxPrice === undefined ? undefined : Number(maxPrice);

        if (
            (min !== undefined && (!Number.isFinite(min) || min < 0)) ||
            (max !== undefined && (!Number.isFinite(max) || max < 0)) ||
            (min !== undefined && max !== undefined && min > max)
        ) {
            return res.status(400).json({
                message: "Invalid price range"
            });
        }

        const escapeRegex = (value) =>
            value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const searchRegex = new RegExp(
            escapeRegex(q.trim()),
            "i"
        );

        const filter = {
            $or: [
                { name: searchRegex },
                { description: searchRegex },
                { category: searchRegex }
            ]
        };

        if (category) {
            filter.category = category;
        }

        if (min !== undefined || max !== undefined) {
            filter.price = {};

            if (min !== undefined) {
                filter.price.$gte = min;
            }

            if (max !== undefined) {
                filter.price.$lte = max;
            }
        }

        if (inStock === "true") {
            filter.stock = { $gt: 0 };
        }

        const parsedLimit = Number.parseInt(limit, 10);
        const resultLimit = Math.min(
            Math.max(Number.isNaN(parsedLimit) ? 20 : parsedLimit, 1),
            50
        );

        const products = await searchProductsInCatalog({
    q,
    category,
    minPrice: min,
    maxPrice: max,
    inStock: inStock === "true",
    limit: resultLimit
});

return res.status(200).json({
    success: true,
    count: products.length,
    products
});
    } catch (error) {
        console.error("Product search failed:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to search products"
        });
    }
};

export {
    getProducts,
    createProduct,
    updateProduct,
    createManyProducts,
    getProductById,
    searchProducts
};
