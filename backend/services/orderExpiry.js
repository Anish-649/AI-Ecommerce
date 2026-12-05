
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";

export async function releaseExpiredOrders() {
  const now = new Date();

  const expiredCandidates = await Order.find({
    status: "pending",
    reservationExpiresAt: { $lte: now },
  }).select("_id");

  for (const candidate of expiredCandidates) {
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        // Claim this reservation only if it is still pending.
        const order = await Order.findOneAndUpdate(
          {
            _id: candidate._id,
            status: "pending",
            reservationExpiresAt: { $lte: now },
          },
          {
            $set: { status: "expired" },
          },
          {
            new: true,
            session,
          }
        );

        if (!order) {
          return;
        }

        // Restore every reserved product.
        for (const item of order.items) {
          const result = await Product.updateOne(
            { _id: item.productId },
            { $inc: { stock: item.qty } },
            { session }
          );

          if (result.matchedCount !== 1) {
            throw new Error(
              `Product not found while releasing stock: ${item.productId}`
            );
          }
        }
      });

      console.log("Expired reservation processed:", candidate._id);
    } catch (error) {
      console.error(
        "Failed to release expired reservation:",
        candidate._id,
        error.message
      );
    } finally {
      await session.endSession();
    }
  }
}

export function startOrderExpiryJob() {
  console.log("Order expiry job started");

  // Run once when the service starts.
  releaseExpiredOrders().catch((error) => {
    console.error("Initial expiry check failed:", error);
  });

  // Check for expired reservations every minute.
  setInterval(() => {
    releaseExpiredOrders().catch((error) => {
      console.error("Expiry check failed:", error);
    });
  }, 60 * 1000);
}
