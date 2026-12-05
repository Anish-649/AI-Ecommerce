
import { executeShoppingTool } from "./shoppingTools.js";
import { chatWithLocalModel } from "./llmService.js";

const MAX_TOOL_CALLS = 5;
const MAX_TOOL_ROUNDS = 5;

// Existing tool execution function
const executeToolCalls = async (toolCalls = []) => {
    if (!Array.isArray(toolCalls)) {
        throw new Error("Tool calls must be an array.");
    }

    if (toolCalls.length > MAX_TOOL_CALLS) {
        throw new Error("Maximum tool call limit exceeded.");
    }

    const results = [];

    for (const call of toolCalls) {
        try {
            const toolName = call.name;
            let args = call.arguments ?? {};

            if (typeof args === "string") {
                args = JSON.parse(args);
            }

            if (
                !toolName ||
                typeof args !== "object" ||
                args === null ||
                Array.isArray(args)
            ) {
                throw new Error("Invalid tool call.");
            }

            const result = await executeShoppingTool(toolName, args);

            results.push({
                toolName,
                success: true,
                result
            });

        } catch (error) {
            results.push({
                toolName: call.name || "unknown",
                success: false,
                error: error.message
            });
        }
    }

    return results;
};


// Actual AI agent workflow
const runShoppingAgent = async (message, history = []) => {
    if (typeof message !== "string" || !message.trim()) {
        throw new Error("A valid message is required.");
    }

    const messages = [
        ...history.map((item) => ({
            role: item.role,
            content: item.text
        })),
        {
            role: "user",
            content: message.trim()
        }
    ];

    let totalToolCalls = 0;

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {

        const aiResponse = await chatWithLocalModel(messages);

        // No tool calls: return the final AI response
        if (!aiResponse.toolCalls.length) {
            return {
                message: aiResponse.content,
                toolResults: totalToolCalls
            };
        }

        if (
            totalToolCalls + aiResponse.toolCalls.length >
            MAX_TOOL_CALLS
        ) {
            throw new Error("Shopping agent tool-call limit exceeded.");
        }

        totalToolCalls += aiResponse.toolCalls.length;

        // Add the assistant's tool calls to the conversation
        messages.push({
            role: "assistant",
            content: aiResponse.content || "",
            tool_calls: aiResponse.toolCalls
        });

        // Execute requested tools
        for (const toolCall of aiResponse.toolCalls) {
            const toolName = toolCall.function?.name;
            const args = toolCall.function?.arguments ?? {};

            const result = await executeToolCalls([
                {
                    name: toolName,
                    arguments: args
                }
            ]);

            const toolResult = result[0];

            // Send the result back to the model
            messages.push({
                role: "tool",
                content: JSON.stringify(toolResult)
            });
        }
    }

    throw new Error("Shopping agent reached its maximum tool rounds.");
};

export { executeToolCalls, runShoppingAgent };
