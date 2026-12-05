
import Product from "../models/Product.js";

const compareProducts = async (productIds = []) => {

    // Validate input
    if (!Array.isArray(productIds) || productIds.length < 2) {
        throw new Error("At least two product IDs are required for comparison.");
    }

    if (productIds.length > 10) {
        throw new Error("You can compare a maximum of 10 products at once.");
    }

    const validIds = productIds.filter(
        id => /^[a-f\d]{24}$/i.test(id)
    );

    if (validIds.length !== productIds.length) {
        throw new Error("One or more product IDs are invalid.");
    }

    // Remove duplicate IDs
    const uniqueIds = [...new Set(validIds)];

    if (uniqueIds.length < 2) {
        throw new Error("Please select at least two different products.");
    }

    // Retrieve actual products from MongoDB
    const foundProducts = await Product.find({
        _id: { $in: uniqueIds }
    })
        .select("name description category price rating stock image")
        .lean();

    if (foundProducts.length !== uniqueIds.length) {
        throw new Error("Some products could not be found in the catalog.");
    }

    // Preserve the order requested by the user
    const products = uniqueIds.map(id =>
        foundProducts.find(
            product => product._id.toString() === id
        )
    );

    // Calculate comparison results
    const cheapest = [...products].sort(
        (a, b) => a.price - b.price
    )[0];

    const highestRating = Math.max(
        ...products.map(product => product.rating ?? 0)
    );

    const highestRated = products
        .filter(product => (product.rating ?? 0) === highestRating)
        .map(product => ({
            id: product._id,
            name: product.name,
            rating: product.rating
        }));    

    const availableProducts = products.filter(
        product => product.stock > 0
    );

    return {
        count: products.length,
        products,
        comparison: {
            cheapest: {
                id: cheapest._id,
                name: cheapest.name,
                price: cheapest.price
            },
            highestRated: highestRated,
            availableCount: availableProducts.length,
            outOfStockCount: products.length - availableProducts.length
        }
    };
};

export default compareProducts;
