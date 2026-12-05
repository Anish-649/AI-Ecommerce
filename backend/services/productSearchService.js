
import Product from "../models/Product.js";

const searchProductsInCatalog = async ({
    q,
    category,
    minPrice,
    maxPrice,
    inStock = false,
    sortBy = "rating",
    limit = 20
}) => {

    const filter = {};

    // Search by keyword when provided
    if (q && typeof q === "string" && q.trim()) {
        const escapeRegex = (value) =>
            value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const searchRegex = new RegExp(
            escapeRegex(q.trim()),
            "i"
        );

        filter.$or = [
            { name: searchRegex },
            { description: searchRegex },
            { category: searchRegex }
        ];
    }

    // Category filter
    if (category) {
        filter.category = category;
    }

    // Price filters
    if (minPrice !== undefined || maxPrice !== undefined) {
        filter.price = {};

        if (minPrice !== undefined) {
            filter.price.$gte = Number(minPrice);
        }

        if (maxPrice !== undefined) {
            filter.price.$lte = Number(maxPrice);
        }
    }

    // Availability filter
    if (inStock) {
        filter.stock = { $gt: 0 };
    }

    // Dynamic sorting
    const sortOptions = {
        rating: { rating: -1 },
        price_low: { price: 1 },
        price_high: { price: -1 },
        newest: { createdAt: -1 }
    };

    const sort = sortOptions[sortBy] || sortOptions.rating;

    // Fetch products
    const products = await Product.find(filter)
        .select("name description category price rating stock image")
        .sort(sort)
        .limit(Math.min(Math.max(Number(limit) || 20, 1), 100))
        .lean();

    return products;
};

export default searchProductsInCatalog;
