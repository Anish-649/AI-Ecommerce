
const shoppingToolDefinitions = [
    {
        name: "search_products",
        description: "Search the store's product catalog using keywords, category, price range and availability. Can also retrieve products without a keyword.",
        parameters: {
            type: "object",
            properties: {
                q: {
                    type: "string",
                    description: "Product name or search keywords."
                },
                category: {
                    type: "string",
                    description: "Product category, such as electronics."
                },
                minPrice: {
                    type: "number",
                    description: "Minimum product price."
                },
                maxPrice: {
                    type: "number",
                    description: "Maximum product price."
                },
                inStock: {
                    type: "boolean",
                    description: "Whether to return only available products."
                },
                sortBy: {
                    type: "string",
                    enum: ["rating", "price_low", "price_high", "newest"],
                    description: "How to sort the results."
                },
                limit: {
                    type: "number",
                    description: "Maximum number of products to return, up to 50."
                }
            },
            required: []
        }
    },
    {
        name: "compare_products",
        description: "Compare two or more products using their MongoDB product IDs. Returns actual prices, ratings and stock information.",
        parameters: {
            type: "object",
            properties: {
                productIds: {
                    type: "array",
                    items: {
                        type: "string"
                    },
                    description: "MongoDB IDs of the products to compare."
                }
            },
            required: ["productIds"]
        }
    },
    {
        name: "get_product_details",
        description: "Retrieve complete available catalog details for one product using its MongoDB ID.",
        parameters: {
            type: "object",
            properties: {
                productId: {
                    type: "string",
                    description: "MongoDB ID of the product."
                }
            },
            required: ["productId"]
        }
    }
];

export default shoppingToolDefinitions;
