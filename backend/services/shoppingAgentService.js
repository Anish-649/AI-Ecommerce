
import { understandShoppingRequest } from "./llmService.js";
import { executeShoppingTool } from "./shoppingTools.js";

// STEP 1: Get products from the actual store catalog.
const getProductCatalog = async () => {
    const result = await executeShoppingTool("search_products", {
        inStock: false,
        limit: 100
    });
    console.log(
        "CATALOG CHECK:",
        result.products?.map(product => ({
            name: product.name,
            price: product.price,
            stock: product.stock
        }))
    );
    return [...new Map(
        (result.products || []).map(product => [
            `${normalizeText(product.name)}|${normalizeText(product.category)}|${Number(product.price)}`,
            product
        ])
    ).values()];
};

// STEP 2: Normalize text for product matching.
const normalizeText = (value = "") => {
    return String(value)
        .toLowerCase()
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
};

const normalizeWord = (word) => {
    const pluralMap = {
        headphones: "headphone",
        earbuds: "earbud",
        speakers: "speaker",
        chargers: "charger",
        backpacks: "backpack",
        keyboards: "keyboard",
        products: "product",
        dresses: "dress",
        hoodies: "hoodie"
    };

    return pluralMap[word] || word;
};


// STEP 3: Find products by name.
// Uses the catalog as a fallback if normal search misses a product.
const findProductByName = async (name) => {
    const normalizedName = normalizeText(name);

    const result = await executeShoppingTool("search_products", {
        q: name,
        inStock: false,
        limit: 20
    });

    const products = result.products || [];

    const exactMatch = products.find(
        product => normalizeText(product.name) === normalizedName
    );

    if (exactMatch) return exactMatch;

    const catalog = await getProductCatalog();

    const exactCatalogMatch = catalog.find(
        product => normalizeText(product.name) === normalizedName
    );

    if (exactCatalogMatch) return exactCatalogMatch;

    const partialMatches = catalog.filter(product => {
        const productName = normalizeText(product.name);

        return productName.includes(normalizedName) ||
            normalizedName.includes(productName);
    });

    return partialMatches.length === 1
        ? partialMatches[0]
        : null;
};

// STEP 4: Retrieve previously displayed products from database.


const getPreviousProducts = async (history = []) => {

    const reversedHistory = [...history].reverse();

    const previousMessage = reversedHistory.find(item =>
        item.role === "assistant" &&
        Array.isArray(item.referenceProducts) &&
        item.referenceProducts.length > 0
    );

    if (!previousMessage) {
        console.log("REFERENCE PRODUCTS NOT FOUND IN HISTORY");
        return [];
    }

    const productIds = [...new Set(
        previousMessage.referenceProducts
            .map(product => product._id)
            .filter(id =>
                typeof id === "string" &&
                /^[a-f\d]{24}$/i.test(id)
            )
    )];

    console.log("REFERENCE PRODUCT IDS:", productIds);

    const products = await Promise.all(
        productIds.map(productId =>
            executeShoppingTool("get_product_details", {
                productId
            }).catch(error => {
                console.error("PRODUCT RETRIEVAL FAILED:", productId, error.message);
                return null;
            })
        )
    );

    const validProducts = products.filter(Boolean);

    console.log(
        "RETRIEVED REFERENCE PRODUCTS:",
        validProducts.map(product => ({
            name: product.name,
            price: product.price,
            rating: product.rating
        }))
    );

    return validProducts;
};



// STEP 5: Identify the customer's shopping purpose.

const getRecommendationProfile = (message) => {
    const text = message.toLowerCase();

    const profiles = [
        {
            name: "meetings",
            pattern: /\b(meeting|video call|online class|conference|zoom)\b/i,
            keywords: ["headphone", "earbud", "microphone", "webcam"]
        },
        {
            name: "travel",
            pattern: /\b(travel|travelling|traveling|trip|journey|commute|flight)\b/i,
            keywords: ["power bank", "earbud", "headphone", "backpack", "charger"]
        },
        {
            name: "music",
            pattern: /\b(music|listening|listen|songs|audio|sound|podcast)\b/i,
            keywords: ["headphone", "earbud", "speaker", "audio"]
        },
        {
            name: "work",
            pattern: /\b(work from home|office|working|productivity|desk|computer)\b/i,
            keywords: ["mouse", "keyboard", "laptop stand", "desk"]
        },
        {
            name: "gaming",
            pattern: /\b(gaming|gamer|video games|gameplay)\b/i,
            keywords: ["gaming", "keyboard", "mouse", "headphone"]
        },
        {
            name: "fitness",
            pattern: /\b(fitness|workout|running|exercise|gym)\b/i,
            keywords: ["smart watch", "earbud", "headphone"]
        }
    ];

    const matchedProfiles = profiles.filter(profile =>
        profile.pattern.test(text)
    );

    if (matchedProfiles.length === 0) {
        return null;
    }

    return {
        name: matchedProfiles.map(profile => profile.name).join(" + "),
        keywords: [
            ...new Set(
                matchedProfiles.flatMap(profile => profile.keywords)
            )
        ]
    };
};


// STEP 6: Extract price constraints.
// Uses the LLM filters when available and falls back to the request text.


const parsePrice = (value) => {
    if (
        value === undefined ||
        value === null ||
        value === ""
    ) {
        return undefined;
    }

    const normalized = String(value).replace(/,/g, "").trim();

    if (!normalized) return undefined;

    const number = Number(normalized);

    return Number.isFinite(number) && number >= 0
        ? number
        : undefined;
};



// STEP 6: Extract price constraints.
const getPriceFilters = (message, filters = {}) => {
    let minPrice = parsePrice(filters.minPrice);
    let maxPrice = parsePrice(filters.maxPrice);

    // Use the original message, NOT normalizeText().
    const underMatch = message.match(
        /\b(?:under|below|less than|upto|up to|max(?:imum)?)\s*(?:₹|rs\.?\s*)?([\d,]+(?:\.\d+)?)/i
    );

    const overMatch = message.match(
        /\b(?:above|over|more than|minimum|at least)\s*(?:₹|rs\.?\s*)?([\d,]+(?:\.\d+)?)/i
    );

    // Explicit price constraints in the user's message
    // take priority over LLM-generated filters.
    if (underMatch) {
        maxPrice = parsePrice(underMatch[1]);
    }

    if (overMatch) {
        minPrice = parsePrice(overMatch[1]);
    }
    console.log("PRICE FILTER DEBUG:", {
        originalMessage: message,
        llmFilters: filters,
        extractedFilters: { minPrice, maxPrice }
    });
    return { minPrice, maxPrice };
};


// STEP 7: Filter recommendation candidates.
const filterRecommendationProducts = (
    products,
    message,
    filters = {}
) => {
    const { minPrice, maxPrice } = getPriceFilters(
        message,
        filters
    );

    return products.filter(product => {
        const price = Number(product.price) || 0;
        const stock = Number(product.stock) || 0;

        if (minPrice !== undefined && price < minPrice) {
            return false;
        }

        if (maxPrice !== undefined && price > maxPrice) {
            return false;
        }

        // Recommendations default to products currently in stock.
        if (filters.inStock !== false && stock <= 0) {
            return false;
        }

        return true;
    });
};

// STEP 8: Rank products against the current request.


const rankRecommendedProducts = (
    products,
    message,
    criteria = [],
    limit = 5
) => {
    const profile = getRecommendationProfile(message);

    // Without a specific recommendation profile,
    // rank products using the actual requested product terms.
    if (!profile) {
        return rankCatalogSearch(
            products,
            message,
            {},
            limit
        );
    }

    const ranked = products.map(product => {
        const name = normalizeText(product.name);
        const description = normalizeText(product.description);

        let relevanceScore = 0;

        for (const keyword of profile.keywords) {
            const normalizedKeyword = normalizeText(keyword);

            if (name.includes(normalizedKeyword)) {
                relevanceScore += 10;
            } else if (description.includes(normalizedKeyword)) {
                relevanceScore += 4;
            }
        }

        return {
            product,
            relevanceScore,
            rating: Number(product.rating) || 0
        };
    });

    return ranked
        .filter(item => item.relevanceScore > 0)
        .sort((a, b) =>
            b.relevanceScore - a.relevanceScore ||
            b.rating - a.rating ||
            a.product.price - b.product.price
        )
        .slice(0, Math.min(Math.max(Number(limit) || 5, 1), 10))
        .map(item => item.product);
};




// STEP 9: Search catalog using product names and descriptions.
const rankCatalogSearch = (
    products,
    message,
    filters = {},
    limit = 5
) => {
    const stopWords = new Set([
        "i", "am", "a", "an", "the", "for", "to", "of",
        "in", "on", "with", "and", "or", "from", "our",
        "store", "find", "show", "search", "get", "want",
        "need", "looking", "something", "product", "products",
        "please", "me", "under", "below", "above", "over",
        "between", "less", "more", "than", "upto", "up", "maximum",
        "sorted", "sort", "price", "by", "ascending", "descending",
        "all", "every", "product", "products", "item", "items",
        "list", "show", "display", "available", "store", "catalog",
        "minimum", "rupees", "rupee", "rs", "classic",
        "suggest", "suggestion", "suggestions",
        "recommend", "recommendation", "recommendations",
        "best", "suitable", "good", "options"
    ]);

    const terms = normalizeText(message)
        .split(" ")
        .filter(term =>
            term.length > 1 &&
            !stopWords.has(term) &&
            !/^\d+$/.test(term)
        );

    const categories = [...new Set(
        products
            .map(product => normalizeText(product.category))
            .filter(Boolean)
    )];

    const explicitCategory = categories.find(category =>
        normalizeText(message).includes(category)
    );

    // Handle requests to display the complete product catalog.
    const filteredProducts = filterRecommendationProducts(
        products,
        message,
        filters
    );
    const allProductsRequest =
        /\b(all|every)\s+(the\s+)?products?\b/i.test(message);

    if (allProductsRequest) {
        return [...filteredProducts]
            .sort((a, b) =>
                Number(a.price) - Number(b.price)
            )
            .slice(0, 100);
    }
    const { minPrice, maxPrice } = getPriceFilters(
        message,
        filters
    );


    const hasPriceFilter =
        minPrice !== undefined || maxPrice !== undefined;


    // If the customer only specifies a budget,
    // return matching products instead of rejecting them
    // for having no keyword relevance score.
    if (terms.length === 0 && hasPriceFilter) {
        return [...filteredProducts]
            .sort((a, b) =>
                Number(a.price) - Number(b.price)
            )
            .slice(0, Math.min(Math.max(Number(limit) || 5, 1), 10));
    }
    console.log("RANKING DEBUG:", {
        message,
        terms,
        filteredCount: filteredProducts.length,
        headphoneCandidates: filteredProducts
            .filter(product => /headphone/i.test(product.name))
            .map(product => ({
                name: product.name,
                stock: product.stock,
                price: product.price,
                category: product.category
            }))
    });
    const ranked = filteredProducts.map(product => {
        const name = normalizeText(product.name);
        const description = normalizeText(product.description);
        const category = normalizeText(product.category);

        let score = 0;
        let nameMatches = 0;

        const productNameWords = name.split(" ").map(normalizeWord);
        const descriptionWords = description.split(" ").map(normalizeWord);

        for (const term of terms) {
            const normalizedTerm = normalizeWord(term);

            if (productNameWords.includes(normalizedTerm)) {
                score += 5;
                nameMatches++;
            } else if (descriptionWords.includes(normalizedTerm)) {
                score += 1.5;
            }
        }

        if (terms.length > 0 && name.includes(terms.join(" "))) {
            score += 8;
        }

        if (explicitCategory && category === explicitCategory) {
            score += 8;
        }

        return {
            product,
            score,
            nameMatches,
            rating: Number(product.rating) || 0
        };
    });

    // Avoid returning unrelated products just because one word matches.
    const minimumScore = terms.length > 1 ? 8 : 5;
    console.log("RANKED DEBUG:", ranked
        .filter(item => /headphone/i.test(item.product.name))
        .map(item => ({
            name: item.product.name,
            score: item.score,
            nameMatches: item.nameMatches
        }))
    );
    return ranked
        .filter(item =>
            item.score >= minimumScore ||
            (explicitCategory && item.product.category &&
                normalizeText(item.product.category) === explicitCategory)
        )
        .sort((a, b) =>
            b.score - a.score ||
            b.nameMatches - a.nameMatches ||
            b.rating - a.rating ||
            a.product.price - b.product.price
        )
        .slice(0, Math.min(Math.max(Number(limit) || 5, 1), 10))
        .map(item => item.product);
};

// STEP 10: Main shopping agent.
const runShoppingAgent = async (message, history = []) => {
    // Handle cheaper-option follow-ups.
    // Retrieve the original reference products from conversation history.
    const previousProducts = await getPreviousProducts(history);
    // Handle cheaper alternatives for a previously selected product.
    const asksForCheaperAlternatives =
        /\b(cheaper alternatives|cheaper options|lower priced alternatives|less expensive alternatives)\b/i.test(message);

    if (
        asksForCheaperAlternatives &&
        previousProducts.length > 0
    ) {
        const catalog = await getProductCatalog();

        const referenceProduct = previousProducts[0];
        console.log("REFERENCE PRODUCT:", {
            name: referenceProduct.name,
            category: referenceProduct.category,
            price: referenceProduct.price
        });

        console.log("CHEAPER CATALOG PRODUCTS:", catalog
            .filter(product =>
                Number(product.price) < Number(referenceProduct.price) &&
                Number(product.stock) > 0
            )
            .map(product => ({
                name: product.name,
                category: product.category,
                price: product.price,
                stock: product.stock
            }))
        );
        // Rank catalog products using the reference product's name.
        const relevantProducts = rankCatalogSearch(
            catalog,
            referenceProduct.name,
            {},
            catalog.length
        );

        const cheaperAlternatives = relevantProducts
            .filter(product =>
                product._id.toString() !== referenceProduct._id.toString() &&
                Number(product.price) < Number(referenceProduct.price) &&
                Number(product.stock) > 0
            )
            .slice(0, 5);

        return {
            intent: "recommend",
            count: cheaperAlternatives.length,
            products: cheaperAlternatives,
            message: cheaperAlternatives.length > 0
                ? `Here are cheaper alternatives to ${referenceProduct.name}, which costs ₹${referenceProduct.price}.`
                : `I couldn't find relevant in-stock alternatives cheaper than ${referenceProduct.name}.`
        };
    }



    // Handle cheaper-option follow-ups.
    // Handle price-comparison follow-ups.
    const asksForCheapest =
        /\b(cheaper|cheapest|less expensive|lower priced|lowest priced|cost less)\b/i.test(message);

    const asksForCostliest =
        /\b(costlier|costly|costliest|more expensive|most expensive|higher priced|highest priced|priciest)\b/i.test(message);

    if (
        (asksForCheapest || asksForCostliest) &&
        previousProducts.length > 0
    ) {
        const sortedProducts = [...previousProducts].sort(
            (a, b) => Number(a.price) - Number(b.price)
        );

        const selectedProduct = asksForCheapest
            ? sortedProducts[0]
            : sortedProducts[sortedProducts.length - 1];

        return {
            intent: "recommend",
            message: asksForCheapest
                ? `The cheapest product from your previous results is ${selectedProduct.name}, priced at ₹${selectedProduct.price}.`
                : `The most expensive product from your previous results is ${selectedProduct.name}, priced at ₹${selectedProduct.price}.`,
            count: 1,
            products: [selectedProduct]
        };
    }

    // Handle highest-rated product follow-ups.
    // Handle highest-rated product follow-ups.
    const asksForHighestRating =
        /\b(highest|best|top|better|higher)\s+(rating|rated)\b/i.test(message);

    if (asksForHighestRating && previousProducts.length > 0) {
        const highestRating = Math.max(
            ...previousProducts.map(product => Number(product.rating) || 0)
        );

        const topRatedProducts = previousProducts.filter(
            product => Number(product.rating) === highestRating
        );

        return {
            intent: "recommend",
            message: `The highest-rated products from your previous results have a rating of ${highestRating}.`,
            count: topRatedProducts.length,
            products: topRatedProducts
        };
    }

    // Handle comparison of the first two previous products.
    const asksForFirstTwo =
        /\bcompare\b.*\b(first|1st)\s+(two|2)\b/i.test(message);

    if (asksForFirstTwo && previousProducts.length >= 2) {
        const firstTwo = previousProducts.slice(0, 2);

        const result = await executeShoppingTool(
            "compare_products",
            {
                productIds: firstTwo.map(product =>
                    product._id.toString()
                )
            }
        );

        return {
            intent: "compare",
            message: "Here is the comparison of the first two products from your previous results.",
            ...result
        };
    }

    // Handle availability of the second previous product.
    const asksForSecondAvailability =
        /\b(second|2nd)\s+product\b/i.test(message) &&
        /\b(available|availability|in stock|stock)\b/i.test(message);

    if (asksForSecondAvailability && previousProducts.length >= 2) {
        const secondProduct = previousProducts[1];

        const details = await executeShoppingTool(
            "get_product_details",
            {
                productId: secondProduct._id.toString()
            }
        );

        return {
            intent: "details",
            message: details.stock > 0
                ? `${details.name} is available. Current stock: ${details.stock}.`
                : `${details.name} is currently out of stock.`,
            product: details
        };
    }


    // Fetch the store catalog once.
    const catalog = await getProductCatalog();

    console.log("CATALOG DEBUG:", {
        totalProducts: catalog.length,
        headphoneProducts: catalog
            .filter(product => /headphone/i.test(product.name))
            .map(product => ({
                name: product.name,
                price: product.price,
                stock: product.stock,
                inStock: product.inStock,
                category: product.category,
                id: product._id
            }))
    });

    // Understand the customer's request.
    const plan = await understandShoppingRequest(

        message,
        history,
        catalog.map(product => ({
            name: product.name,
            category: product.category,
            price: product.price,
            rating: product.rating
        }))
    );
    console.log("AI SHOPPING PLAN:", JSON.stringify(plan, null, 2));

    console.log("EXECUTING INTENT:", plan.intent);

    if (plan.clarificationNeeded) {
        return {
            intent: plan.intent,
            message: plan.clarificationQuestion ||
                "Could you clarify what you are looking for?"
        };
    }

    // PRODUCT SEARCH.
    // PRODUCT SEARCH.
    if (plan.intent === "search") {
        const profile = getRecommendationProfile(message);

        const products = profile
            ? rankRecommendedProducts(
                filterRecommendationProducts(
                    catalog,
                    message,
                    plan.filters || {}
                ),
                message,
                plan.criteria || [],
                plan.filters?.limit || 5
            )
            : rankCatalogSearch(
                catalog,
                message,
                plan.filters || {},
                plan.filters?.limit || 5
            );

        return {
            intent: profile ? "recommend" : "search",
            filters: plan.filters,
            recommendationProfile: profile?.name || "general",
            count: products.length,
            products,
            message: products.length > 0
                ? profile
                    ? "Here are products matching your requirements."
                    : `I found ${products.length} relevant products in our store.`
                : "I couldn't find products matching your requirements."
        };
    }



    // INTELLIGENT PRODUCT RECOMMENDATION.
    if (plan.intent === "recommend") {
        // Important: Never restrict recommendations to Qwen's productNames.
        // Always rank against the actual catalog.
        const candidates = filterRecommendationProducts(
            catalog,
            message,
            plan.filters || {}
        );

        const rankedProducts = rankRecommendedProducts(
            candidates,
            message,
            plan.criteria || [],
            plan.filters?.limit || 5
        );

        const profile = getRecommendationProfile(
            message,
            plan.criteria || []
        );

        return {
            intent: "recommend",
            filters: plan.filters,
            recommendationProfile: profile?.name || "general",
            count: rankedProducts.length,
            products: rankedProducts,
            message: rankedProducts.length > 0
                ? "Here are the products most relevant to your requirements."
                : "I couldn't find suitable in-stock products matching your requirements."
        };
    }

    // PRODUCT COMPARISON.
    if (plan.intent === "compare") {
        const names = plan.productNames || [];

        if (names.length < 2) {
            return {
                intent: "compare",
                message: "Which two products would you like me to compare?"
            };
        }

        const products = await Promise.all(
            names.slice(0, 10).map(findProductByName)
        );

        const missingProducts = names.filter(
            (name, index) => !products[index]
        );

        if (missingProducts.length > 0) {
            return {
                intent: "compare",
                message: `I couldn't find these products: ${missingProducts.join(", ")}.`
            };
        }

        const result = await executeShoppingTool(
            "compare_products",
            {
                productIds: products.map(product =>
                    product._id.toString()
                )
            }
        );

        return {
            intent: "compare",
            message: "Here is the comparison of your selected products.",
            criteria: plan.criteria,
            ...result
        };
    }

    // PRODUCT DETAILS.
    if (plan.intent === "details") {
        const productName = plan.productNames?.[0];

        if (!productName) {
            return {
                intent: "details",
                message: "Which product would you like to know more about?"
            };
        }

        const product = await findProductByName(productName);

        if (!product) {
            return {
                intent: "details",
                message: `I couldn't find ${productName} in the catalog.`
            };
        }

        const details = await executeShoppingTool(
            "get_product_details",
            {
                productId: product._id.toString()
            }
        );

        return {
            intent: "details",
            message: "Here are the product details.",
            product: details
        };
    }

    // GENERAL CONVERSATION.
    return {
        intent: "general",
        message: plan.clarificationQuestion ||
            "I can help you search, compare and understand products. What are you looking for?"
    };
};

export { runShoppingAgent };
