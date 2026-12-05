import mongoose from "mongoose";
import dotenv from "dotenv";
import { runShoppingAgent } from "./services/shoppingAgentService.js";

dotenv.config();

const test = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected.");
        console.log("Testing product details...\n");

        const result = await runShoppingAgent(
            "Tell me about Wireless Headphones."
        );

        console.log("Intent:", result.intent);

        if (result.product) {
            console.log("\nProduct details:");
            console.log("Name:", result.product.name);
            console.log("Price: ₹", result.product.price);
            console.log("Category:", result.product.category);
            console.log("Rating:", result.product.rating);
            console.log("Stock:", result.product.stock);
            console.log("Description:", result.product.description);
        } else {
            console.log("Message:", result.message);
        }

        console.log("\nTEST COMPLETED");

    } catch (error) {
        console.error("TEST FAILED:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

test();