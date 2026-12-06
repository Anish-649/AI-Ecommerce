
import ollama from "ollama";
import shoppingToolDefinitions from "./shoppingToolDefinitions.js";

const MODEL = process.env.OLLAMA_MODEL || "qwen3:4b";

const ollamaTools = shoppingToolDefinitions.map((tool) => ({
    type: "function",
    function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters
    }
}));

const UNDERSTANDING_PROMPT = `
You are the language-understanding engine of an AI shopping assistant.

Convert the customer's shopping request into a structured JSON plan.
You do NOT execute tools. Node.js will execute the plan.

Supported intents:
- search: find products using category, budget or keywords.
- compare: compare two or more named products.
- details: retrieve information about a specific product.
- recommend: recommend products based on customer requirements.
- general: general shopping conversation or unclear request.

Understand natural-language phrasing. Do not depend on exact keywords.

Rules:
1. Extract actual product names mentioned by the customer.
2. For comparisons, extract every product separately.
3. Use exact product names from the available catalog whenever possible.
4. Do not invent product names.
5. Extract budget, category, availability and sorting preferences.
6. Allowed categories: electronics, fashion, clothing, books, home.
7. Allowed sortBy values: rating, price_low, price_high, newest.
8. Use conversation history for references such as "that one", "cheaper option" or "the second product".
9. For "cheaper option", identify the cheapest product among the relevant products previously shown.
10. Music listening, audio, sound, headphones, speakers and earbuds generally refer to electronics.
11. If multiple products could match, ask a clarification question.
12. Never invent prices, ratings, stock or specifications.
13. Return valid JSON only. No Markdown or explanations.
14. Requests using "show me", "find", "search", "display",
    "list" or "browse" should use the search intent.
15. Requests using "tell me about", "what are the details",
    "explain the specifications" or "more information about"
    should use the details intent.
16. A product name alone does not automatically mean details.
17. Prefer search when the customer wants to see available products.

Examples:

Customer: Which is better, wireless headphones or wireless mouse?
{
  "intent": "compare",
  "productNames": ["Wireless Headphones", "Wireless Mouse"],
  "filters": {},
  "criteria": ["price", "rating", "features"],
  "clarificationNeeded": false,
  "clarificationQuestion": ""
}

Customer: Find electronics under 3000 rupees.
{
  "intent": "search",
  "productNames": [],
  "filters": {
    "category": "electronics",
    "maxPrice": 3000,
    "inStock": true,
    "sortBy": "rating",
    "limit": 5
  },
  "criteria": [],
  "clarificationNeeded": false,
  "clarificationQuestion": ""
}

Customer: Tell me about wireless headphones.
{
  "intent": "details",
  "productNames": ["Wireless Headphones"],
  "filters": {},
  "criteria": [],
  "clarificationNeeded": false,
  "clarificationQuestion": ""
}

Customer: Recommend something for listening to music under 2500.
{
  "intent": "recommend",
  "productNames": [],
  "filters": {
    "category": "electronics",
    "maxPrice": 2500,
    "inStock": true,
    "sortBy": "rating",
    "limit": 5
  },
  "criteria": ["music", "rating", "price"],
  "clarificationNeeded": false,
  "clarificationQuestion": ""
}

Customer: Show me the cheaper option.
{
  "intent": "recommend",
  "productNames": ["Exact cheapest product name from previous results"],
  "filters": {},
  "criteria": ["cheapest", "previous_results"],
  "clarificationNeeded": false,
  "clarificationQuestion": ""
}

Return exactly this JSON structure:
{
  "intent": "search | compare | details | recommend | general",
  "productNames": [],
  "filters": {
    "q": null,
    "category": null,
    "minPrice": null,
    "maxPrice": null,
    "inStock": null,
    "sortBy": "rating",
    "limit": 5
  },
  "criteria": [],
  "clarificationNeeded": false,
  "clarificationQuestion": ""
}
`;

const normalizePlan = (plan) => {
    const allowedIntents = [
        "search",
        "compare",
        "details",
        "recommend",
        "general"
    ];

    const allowedSorts = [
        "rating",
        "price_low",
        "price_high",
        "newest"
    ];

    const allowedCategories = [
        "electronics",
        "fashion",
        "clothing",
        "books",
        "home"
    ];

    const rawFilters = plan.filters || {};

    const validNumber = (value) => {
        if (value === null || value === undefined || value === "") {
            return undefined;
        }

        const number = Number(value);

        return Number.isFinite(number) && number >= 0
            ? number
            : undefined;
    };

    const category = typeof rawFilters.category === "string"
        ? rawFilters.category.toLowerCase()
        : undefined;

    const sortBy = allowedSorts.includes(rawFilters.sortBy)
        ? rawFilters.sortBy
        : "rating";

    return {
        intent: allowedIntents.includes(plan.intent)
            ? plan.intent
            : "general",

        productNames: Array.isArray(plan.productNames)
            ? plan.productNames
                .filter(name => typeof name === "string" && name.trim())
                .map(name => name.trim())
                .slice(0, 10)
            : [],

        filters: {
            q: typeof rawFilters.q === "string"
                ? rawFilters.q.trim()
                : undefined,

            category: allowedCategories.includes(category)
                ? category
                : undefined,

            minPrice: validNumber(rawFilters.minPrice),
            maxPrice: validNumber(rawFilters.maxPrice),

            inStock: typeof rawFilters.inStock === "boolean"
                ? rawFilters.inStock
                : true,

            sortBy,

            limit: Math.min(
                10,
                Math.max(1, Number(rawFilters.limit) || 5)
            )
        },

        criteria: Array.isArray(plan.criteria)
            ? plan.criteria
                .filter(item => typeof item === "string")
                .slice(0, 10)
            : [],

        clarificationNeeded: plan.clarificationNeeded === true,

        clarificationQuestion:
            typeof plan.clarificationQuestion === "string"
                ? plan.clarificationQuestion
                : ""
    };
};

const understandShoppingRequest = async (
    message,
    history = [],
    catalog = []
) => {
    try {
        const conversationHistory = history
            .slice(-6)
            .map(item => ({
                role: item.role === "assistant" ? "assistant" : "user",
                content: [
                    typeof item.text === "string" ? item.text.slice(0, 500) : "",
                    item.products?.length
                        ? `Previously displayed products: ${JSON.stringify(item.products)}`
                        : ""
                ].filter(Boolean).join("\n")
            }))
            .filter(item => item.content);



        const catalogContext = catalog.slice(0, 50).map(product => ({
            name: product.name,
            category: product.category,
            price: product.price,
            rating: product.rating
        }));

        const response = await ollama.chat({
            model: MODEL,

            messages: [
                {
                    role: "system",
                    content: UNDERSTANDING_PROMPT
                },
                {
                    role: "system",
                    content: `
AVAILABLE PRODUCT CATALOG:

${JSON.stringify(catalogContext)}

Use this catalog to identify products.
For comparisons, return exact product names from this catalog.
Resolve shortened names only when the intended product is clear.
Never invent a product that is not in this catalog.
If multiple products could match, ask for clarification.
For follow-up requests, use the previously displayed products in conversation history.
`
                },
                ...conversationHistory,
                {
                    role: "user",
                    content: message
                }
            ],

            format: "json",
            stream: false,
            think: false,
            keep_alive: "5m",

            options: {
                temperature: 0,
                num_predict: 350,
                num_ctx: 4096
            }
        });

        const content = response.message?.content || "";

        if (!content.trim()) {
            throw new Error("Qwen returned an empty response.");
        }

        const parsed = JSON.parse(content);
        const plan = normalizePlan(parsed);

        console.log("SHOPPING PLAN:", JSON.stringify(plan, null, 2));

        return plan;

    } catch (error) {
        console.error("Shopping understanding error:", error.message);

        throw new Error(
            "Unable to understand the shopping request."
        );
    }
};

// Retained for the earlier experimental tool-calling workflow.
const chatWithLocalModel = async (messages = []) => {
    try {
        const response = await ollama.chat({
            model: MODEL,
            messages,
            tools: ollamaTools,
            stream: false,
            think: false,
            keep_alive: "5m",
            options: {
                temperature: 0.2,
                num_predict: 300,
                num_ctx: 4096
            }
        });

        return {
            content: response.message?.content || "",
            toolCalls: response.message?.tool_calls || []
        };

    } catch (error) {
        console.error("Ollama error:", error.message);

        throw new Error(
            "Unable to communicate with the local AI model."
        );
    }
};

export {
    chatWithLocalModel,
    understandShoppingRequest
};
