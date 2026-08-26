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
};

async function updateProduct(req, res) {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
            }
        );

        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({
            message: "Failed to update product",
        });
    }
}


export { getProducts, createProduct, updateProduct, createManyProducts, };