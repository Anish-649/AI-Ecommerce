
import { runShoppingAgent } from "../services/shoppingAgentService.js";

const chatWithAssistant = async (req, res) => {
    console.log("ASSISTANT CONTROLLER HIT:", req.body.message);
    try {

        const { message, history = [] } = req.body;

        if (
            !message ||
            typeof message !== "string" ||
            !message.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid message is required"
            });
        }

        if (message.length > 500) {
            return res.status(400).json({
                success: false,
                message: "Message is too long"
            });
        }

        if (!Array.isArray(history) || history.length > 10) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation history"
            });
        }


        const safeHistory = history.map((item) => ({
            role: item.role === "assistant" ? "assistant" : "user",

            text: typeof item.text === "string"
                ? item.text.slice(0, 500)
                : "",

            products: Array.isArray(item.products)
                ? item.products.slice(0, 10).filter(
                    product =>
                        product &&
                        typeof product._id === "string" &&
                        typeof product.name === "string"
                ).map(product => ({
                    _id: product._id,
                    name: product.name.slice(0, 150),
                    price: Number(product.price) || 0,
                    rating: Number(product.rating) || 0,
                    category: typeof product.category === "string"
                        ? product.category
                        : ""
                }))
                : [],

            referenceProducts: Array.isArray(item.referenceProducts)
                ? item.referenceProducts.slice(0, 10).filter(
                    product =>
                        product &&
                        typeof product._id === "string" &&
                        typeof product.name === "string"
                ).map(product => ({
                    _id: product._id,
                    name: product.name.slice(0, 150),
                    price: Number(product.price) || 0,
                    rating: Number(product.rating) || 0,
                    category: typeof product.category === "string"
                        ? product.category
                        : ""
                }))
                : []
        }));


        const result = await runShoppingAgent(
            message.trim(),
            safeHistory
        );

        return res.status(200).json({
            success: true,
            ...result
        });

    } catch (error) {
        console.error("Assistant error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong with the shopping assistant"
        });
    }
};

export { chatWithAssistant };
