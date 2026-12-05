import Product from "../models/Product.js";
import searchProductsInCatalog from "./productSearchService.js";

const extractBudget = (message) => {
    const match = message.match(
        /(?:under|below|less than|up to|upto|within|maximum|max|budget(?: of)?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i
    );

    if (!match) return undefined;

    const amount = Number(match[1].replace(/,/g, ""));

    return Number.isFinite(amount) && amount > 0
        ? amount
        : undefined;
};

const extractSearchKeywords = (message) => {
    let cleaned = message
        .toLowerCase()
        .replace(/₹\s*[\d,]+/g, "")
        .replace(/(?:under|below|less than|up to|upto|within|maximum|max|budget(?: of)?)\s*(?:₹|rs\.?|inr)?\s*[\d,]+/gi, "")
        .replace(/[?!.,]/g, " ");

    const stopWords = [
        "i", "need", "want", "looking", "look",
        "for", "show", "find", "suggest", "recommend",
        "me", "some", "please", "can", "you",
        "get", "buy", "a", "an", "the",
        "best", "good", "product", "products",
        "under", "below", "with", "my", "is",
        "are", "within", "budget", "of"
    ];

    const words = cleaned
        .split(/\s+/)
        .filter(word => word && !stopWords.includes(word));

    return words;
};

const generateCandidates = (words) => {
    const candidates = [];

    for (let i = words.length; i > 0; i--) {
        candidates.push(words.slice(0, i).join(" "));
    }

    return [...new Set(candidates)];
};

const generateProductResponse = (products, budget) => {
    if (products.length === 0) {
        return "I couldn't find matching products in your budget. Would you like to increase your budget or try another product?";
    }

    const product = products[0];

    let response = `I found ${products.length} matching product${products.length > 1 ? "s" : ""}. `;

    response += `One option is ${product.name}, priced at ₹${product.price}. `;

    if (product.rating !== undefined) {
        response += `It has a rating of ${product.rating}. `;
    }

    if (product.stock > 0) {
        response += `It is currently in stock. `;
    }

    if (budget !== undefined) {
        response += `It fits your budget of ₹${budget}. `;
    }

    response += "Would you like to explore more options?";

    return response;
};

const processShoppingMessage = async (message, history = []) => {

    // Find the most recently recommended products

    // Collect products from previous assistant messages
    const assistantMessages = history.filter(
        item => item.role === "assistant" && item.productIds?.length > 0
    );

    const allProductIds = [
        ...new Set(
            assistantMessages.flatMap(item => item.productIds)
        )
    ].filter(id => /^[a-f\d]{24}$/i.test(id));

    let previousProducts = [];

    if (allProductIds.length > 0) {
        const foundProducts = await Product.find({
            _id: { $in: allProductIds }
        }).lean();

        // Preserve the order in which products were recommended
        previousProducts = allProductIds
            .map(id => foundProducts.find(
                product => product._id.toString() === id
            ))
            .filter(Boolean);
    }

    const normalizedMessage = message.toLowerCase();


    // Handle product comparison
    // Handle product comparison
    if (
        /compare|comparison|which one|which is better/i.test(normalizedMessage)
    ) {
        if (previousProducts.length < 2) {
            return {
                intent: "product_comparison",
                message: "I need at least two products to compare. Please search for products first, or tell me the names of the two products.",
                products: previousProducts,
                comparison: null,
                assistantMode: "mock"
            };
        }

        const productsToCompare = previousProducts.slice(0, 2);

        const [first, second] = productsToCompare;

        let comparisonMessage = `Here is a comparison between ${first.name} and ${second.name}.\n\n`;

        comparisonMessage += first.price < second.price
            ? `${first.name} is cheaper.\n`
            : first.price > second.price
                ? `${second.name} is cheaper.\n`
                : "Both products have the same price.\n";

        comparisonMessage += first.rating > second.rating
            ? `${first.name} has a better rating.\n`
            : first.rating < second.rating
                ? `${second.name} has a better rating.\n`
                : "Both products have the same rating.\n";

        return {
            intent: "product_comparison",
            message: comparisonMessage,
            products: productsToCompare,
            comparison: {
                price: [first.price, second.price],
                rating: [first.rating, second.rating],
                stock: [first.stock, second.stock]
            },
            assistantMode: "mock"
        };
    }


    // Handle product rating questions
    if (
        /rating|rated|review|reviews/i.test(normalizedMessage) &&
        previousProducts.length > 0
    ) {
        const product = previousProducts[0];

        return {
            intent: "product_question",
            message: `${product.name} has a rating of ${product.rating ?? "not available"}.`,
            products: [product],
            assistantMode: "mock"
        };
    }

    // Handle similar product requests
    if (
        /similar|alternative|alternatives|other options/i.test(normalizedMessage) &&
        previousProducts.length > 0
    ) {
        const product = previousProducts[0];

        const similarProducts = await searchProductsInCatalog({
            q: product.category,
            category: product.category,
            inStock: true,
            limit: 10
        });

        const filteredProducts = similarProducts.filter(
            item => item._id.toString() !== product._id.toString()
        );

        return {
            intent: "similar_products",
            message: filteredProducts.length > 0
                ? `Here are some alternatives in the ${product.category} category.`
                : `I couldn't find other available products in the ${product.category} category.`,
            products: filteredProducts,
            assistantMode: "mock"
        };
    }

    const budget = extractBudget(message);
    const keywords = extractSearchKeywords(message);

    if (keywords.length === 0) {
        return {
            message: "What product are you looking for? You can tell me the product name and your budget.",
            intent: "clarification",
            products: [],
            assistantMode: "mock"
        };
    }

    const candidates = generateCandidates(keywords);

    let products = [];
    let searchQueryUsed = "";

    // Try increasingly shorter search phrases.
    for (const query of candidates) {
        products = await searchProductsInCatalog({
            q: query,
            maxPrice: budget,
            inStock: true,
            limit: 10
        });

        if (products.length > 0) {
            searchQueryUsed = query;
            break;
        }
    }

    return {
        message: generateProductResponse(products, budget),
        intent: "product_search",
        searchQueryUsed,
        extractedBudget: budget ?? null,
        products,
        assistantMode: "mock"
    };
};

export default processShoppingMessage;
