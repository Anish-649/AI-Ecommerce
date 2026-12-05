
const detectShoppingIntent = (message) => {
    const text = message.toLowerCase().trim();

    // Product comparison
    if (
        /\b(compare|comparison|versus|vs)\b/.test(text)
    ) {
        return {
            intent: "compare",
            query: text
        };
    }

    // Product details
    if (
        /\b(details|specifications|specs|information|tell me about)\b/.test(text)
    ) {
        return {
            intent: "details",
            query: text
        };
    }

    // Product search and recommendations
    if (
        /\b(find|search|show|recommend|suggest|looking for|under|below|within|budget)\b/.test(text)
    ) {
        return {
            intent: "search",
            query: text
        };
    }

    return {
        intent: "general",
        query: text
    };
};

export default detectShoppingIntent;
