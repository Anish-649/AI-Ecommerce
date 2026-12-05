
import mongoose from "mongoose";
import dotenv from "dotenv";
import { runShoppingAgent } from "./services/shoppingAgentService.js";

dotenv.config();

const test = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected.");
        console.log("Testing product comparison...\n");

        const result = await runShoppingAgent(
            "Compare Phone Charger and Wireless Mouse. Which offers better value?"
        );

        console.log("\nIntent:", result.intent);

        if (result.products) {
            result.products.forEach(product => {
                console.log(
                    `${product.name} | ₹${product.price} | Rating: ${product.rating} | Stock: ${product.stock}`
                );
            });
        }

        if (result.comparison) {
            console.log("\nComparison summary:");
            console.log(result.comparison);
        }

        if (result.message) {
            console.log("\nMessage:", result.message);
        }

        console.log("\nTEST COMPLETED");

    } catch (error) {
        console.error("\nTEST FAILED:", error.message);

    } finally {
        await mongoose.disconnect();
    }
};

test();
