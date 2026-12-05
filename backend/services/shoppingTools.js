
import searchProductsInCatalog from "./productSearchService.js";
import compareProducts from "./productComparisonService.js";
import Product from "../models/Product.js";

const shoppingTools = {

    search_products: async (args = {}) => {
        const products = await searchProductsInCatalog({
            q: args.q,
            category: args.category,
            minPrice: args.minPrice,
            maxPrice: args.maxPrice,
            inStock: args.inStock ?? true,
            sortBy: args.sortBy || "rating",
            limit: Math.min(
  Math.max(Number(args.limit) || 5, 1),
  100
)
        });

        return {
            count: products.length,
            products
        };
    },

    compare_products: async (args = {}) => {
        return await compareProducts(args.productIds || []);
    },

    get_product_details: async (args = {}) => {
        if (!args.productId ||
            !/^[a-f\d]{24}$/i.test(args.productId)) {
            throw new Error("A valid product ID is required.");
        }

        const product = await Product.findById(args.productId)
            .select("name description category price rating stock image")
            .lean();

        if (!product) {
            throw new Error("Product not found.");
        }

        return product;
    }
};

const executeShoppingTool = async (toolName, args = {}) => {

    const tool = shoppingTools[toolName];

    if (!tool) {
        throw new Error(`Unknown shopping tool: ${toolName}`);
    }

    return await tool(args);
};

export { shoppingTools, executeShoppingTool };
