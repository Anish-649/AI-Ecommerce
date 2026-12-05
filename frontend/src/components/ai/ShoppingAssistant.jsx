
import { useState } from "react";
import {
    Bot,
    MessageCircle,
    X,
    Send,
    ShoppingCart
} from "lucide-react";

import { useCart } from "../../pages/context/CartContext";
import "./shoppingAssistant.css";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

function ShoppingAssistant() {
    const { addToCart } = useCart();

    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);

    const [messages, setMessages] = useState([
        {
            role: "assistant",
            text: "Hi! I'm your shopping assistant. Tell me what you're looking for, and I'll help you find products from our store."
        }
    ]);

    async function sendMessage(event) {
        event.preventDefault();

        const userMessage = input.trim();

        if (!userMessage || loading) return;

        setMessages((previous) => [
            ...previous,
            {
                role: "user",
                text: userMessage
            }
        ]);

        setInput("");
        setLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/assistant/chat`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        message: userMessage,

                        history: messages.slice(-8).map((msg) => ({
                            role: msg.role,
                            text: msg.text,
                            products: (msg.products || []).map(product => ({
                                _id: product._id,
                                name: product.name,
                                price: product.price,
                                rating: product.rating,
                                category: product.category
                            })),
                            referenceProducts: (msg.referenceProducts || []).map(product => ({
                                _id: product._id,
                                name: product.name,
                                price: product.price,
                                rating: product.rating,
                                category: product.category
                            }))
                        }))

                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Assistant request failed"
                );
            }

            // Support all three backend response types.
            const products =
                data.products ||
                (data.product ? [data.product] : []);

            let responseText = data.message || "";

            if (!responseText) {
                if (data.intent === "search") {
                    responseText = products.length > 0
                        ? `I found ${products.length} products matching your requirements.`
                        : "I couldn't find any products matching your requirements.";
                } else if (data.intent === "compare") {
                    responseText = "Here is the comparison of your selected products.";
                } else if (data.intent === "details") {
                    responseText = products.length > 0
                        ? "Here are the product details."
                        : "I couldn't find that product.";
                } else {
                    responseText = "How can I help you with your shopping?";
                }
            }


            const previousReferenceProducts = [...messages]
                .reverse()
                .find(msg =>
                    msg.role === "assistant" &&
                    Array.isArray(msg.referenceProducts) &&
                    msg.referenceProducts.length > 0
                )?.referenceProducts || [];


            const normalizedMessage = userMessage.trim().toLowerCase();

            const isNewProductRequest =
                /^(suggest|recommend|find|search for|i want|i need)\b/i.test(normalizedMessage) ||
                /^(show me|display|list)\s+(some|all|available|new|other)\b/i.test(normalizedMessage);


            const shouldUpdateReferences =
                ["search", "recommend", "compare"].includes(data.intent) &&
                products.length > 0;

            const referenceProducts =
                shouldUpdateReferences
                    ? products
                    : previousReferenceProducts.length > 0
                        ? previousReferenceProducts
                        : products;



            setMessages((previous) => [
                ...previous,
                {
                    role: "assistant",
                    text: responseText,
                    products,
                    referenceProducts,
                    comparison: data.comparison || null,
                    intent: data.intent || "general"
                }
            ]);

        } catch (error) {
            console.error("Assistant error:", error);

            setMessages((previous) => [
                ...previous,
                {
                    role: "assistant",
                    text: `Error: ${error.message}`
                }
            ]);
        } finally {
            setLoading(false);
        }
    }

    function handleAddToCart(product) {
        const added = addToCart(product);

        if (!added) {
            return;
        }

        setMessages((previous) => [
            ...previous,
            {
                role: "assistant",
                text: `${product.name} has been added to your cart.`
            }
        ]);
    }

    function formatPrice(price) {
        return Number(price).toLocaleString("en-IN");
    }

    return (
        <div className="shopping-assistant">

            {isOpen && (
                <div className="assistant-window">

                    <div className="assistant-header">

                        <div className="assistant-header-info">
                            <div className="assistant-avatar">
                                <Bot size={22} />
                            </div>

                            <div>
                                <h3>Shopping Assistant</h3>
                                <span>Database-connected demo</span>
                            </div>
                        </div>

                        <button
                            className="assistant-close"
                            onClick={() => setIsOpen(false)}
                            aria-label="Close assistant"
                        >
                            <X size={20} />
                        </button>

                    </div>

                    <div className="assistant-messages">

                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`assistant-message ${message.role}`}
                            >

                                <div className="message-text">
                                    {message.text}
                                </div>

                                {/* Product comparison */}
                                {message.intent === "compare" &&
                                    message.comparison &&
                                    message.products?.length >= 2 && (

                                        <div className="assistant-comparison">

                                            <h4>Product Comparison</h4>

                                            <table>
                                                <thead>
                                                    <tr>
                                                        <th>Feature</th>

                                                        {message.products.map((product) => (
                                                            <th key={product._id}>
                                                                {product.name}
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    <tr>
                                                        <td>Price</td>

                                                        {message.products.map((product) => (
                                                            <td key={product._id}>
                                                                ₹{formatPrice(product.price)}
                                                            </td>
                                                        ))}
                                                    </tr>

                                                    <tr>
                                                        <td>Rating</td>

                                                        {message.products.map((product) => (
                                                            <td key={product._id}>
                                                                ★ {product.rating ?? "N/A"}
                                                            </td>
                                                        ))}
                                                    </tr>

                                                    <tr>
                                                        <td>Stock</td>

                                                        {message.products.map((product) => (
                                                            <td key={product._id}>
                                                                {product.stock}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                </tbody>
                                            </table>

                                            <div className="comparison-summary">

                                                <p>
                                                    <strong>Cheapest:</strong>{" "}
                                                    {message.comparison.cheapest?.name}
                                                    {" "} — ₹
                                                    {formatPrice(
                                                        message.comparison.cheapest?.price
                                                    )}
                                                </p>

                                                <p>
                                                    <strong>Highest rated:</strong>{" "}
                                                    {message.comparison.highestRated
                                                        ?.map((product) => product.name)
                                                        .join(", ") || "N/A"}
                                                </p>

                                                <p>
                                                    <strong>In stock:</strong>{" "}
                                                    {message.comparison.availableCount}
                                                </p>

                                                <p>
                                                    <strong>Out of stock:</strong>{" "}
                                                    {message.comparison.outOfStockCount}
                                                </p>

                                            </div>

                                        </div>
                                    )}

                                {/* Product cards: search, comparison and details */}
                                {message.products?.length > 0 && (

                                    <div className="assistant-products">

                                        {message.products.map((product) => {
                                            const stock = Number(product.stock ?? 0);
                                            const isOutOfStock = !Number.isFinite(stock) || stock <= 0;

                                            return (
                                                <div
                                                    className="assistant-product-card"
                                                    key={product._id}
                                                >

                                                    <img
                                                        src={product.image}
                                                        alt={product.name}
                                                    />

                                                    <div className="assistant-product-info">

                                                        <h4>{product.name}</h4>

                                                        <p>
                                                            ₹{formatPrice(product.price)}
                                                        </p>

                                                        {product.rating !== undefined && (
                                                            <span>
                                                                ★ {product.rating}
                                                            </span>
                                                        )}

                                                        <p>
                                                            {product.stock > 0
                                                                ? `In stock: ${product.stock}`
                                                                : "Out of stock"}
                                                        </p>

                                                        {!isOutOfStock && (
                                                            <button
                                                                onClick={() => handleAddToCart(product)}
                                                                title="Add to cart"
                                                            >
                                                                <ShoppingCart size={15} />
                                                                Add to Cart
                                                            </button>
                                                        )}
                                                    </div>

                                                </div>
                                            );
                                        })}

                                    </div>
                                )}

                            </div>
                        ))}

                        {loading && (
                            <div className="assistant-message assistant">
                                Searching your product catalog...
                            </div>
                        )}

                    </div>

                    <form
                        className="assistant-input-area"
                        onSubmit={sendMessage}
                    >

                        <input
                            type="text"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            placeholder="Ask about a product..."
                            disabled={loading}
                        />

                        <button
                            type="submit"
                            disabled={loading || !input.trim()}
                            aria-label="Send message"
                        >
                            <Send size={18} />
                        </button>

                    </form>

                    <div className="assistant-disclaimer">
                        Demo assistant · Recommendations use store catalog data
                    </div>

                </div>
            )}

            <button
                className="assistant-toggle"
                onClick={() => setIsOpen((previous) => !previous)}
                aria-label={
                    isOpen
                        ? "Close shopping assistant"
                        : "Open shopping assistant"
                }
            >
                {isOpen ? (
                    <X size={25} />
                ) : (
                    <MessageCircle size={25} />
                )}
            </button>

        </div>
    );
}

export default ShoppingAssistant;
