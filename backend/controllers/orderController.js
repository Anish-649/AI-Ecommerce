import Razorpay from "razorpay";
import crypto from "crypto";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import AuditLog from "../models/AuditLog.js";
import mongoose from "mongoose";


const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});


// POST /api/orders/create
// Creates a Razorpay order in test mode for the given cart total.
// POST /api/orders/create

const createOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Cart items are required",
      });
    }

    // 1. Validate and combine duplicate product IDs.
    const quantities = new Map();

    for (const item of items) {
      const productId = String(item.productId || "");
      const qty = item.qty;

      if (
        !mongoose.Types.ObjectId.isValid(productId) ||
        !Number.isSafeInteger(qty) ||
        qty <= 0
      ) {
        return res.status(400).json({
          message: "Invalid product or quantity",
        });
      }

      const newQty = (quantities.get(productId) || 0) + qty;

      if (!Number.isSafeInteger(newQty)) {
        return res.status(400).json({
          message: "Invalid total quantity",
        });
      }

      quantities.set(productId, newQty);
    }

    const productIds = [...quantities.keys()];

    // 2. Read products and calculate the initial amount.
    const products = await Product.find({
      _id: { $in: productIds },
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        message: "One or more products do not exist",
      });
    }

    const productMap = new Map(
      products.map((product) => [
        product._id.toString(),
        product,
      ])
    );

    let initialTotal = 0;

    for (const [productId, qty] of quantities) {
      const product = productMap.get(productId);

      if (
        !Number.isFinite(product.price) ||
        product.price <= 0
      ) {
        return res.status(400).json({
          message: "Invalid product price",
        });
      }

      if (product.stock < qty) {
        return res.status(409).json({
          message: `Insufficient stock for ${product.name}`,
        });
      }

      initialTotal += product.price * qty;
    }

    if (
      !Number.isFinite(initialTotal) ||
      initialTotal <= 0
    ) {
      return res.status(400).json({
        message: "Invalid calculated order amount",
      });
    }

    const amountInPaise = Math.round(initialTotal * 100);

    // 3. Create Razorpay order.
    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    });

    const reservationExpiresAt = new Date(
      Date.now() + 15 * 60 * 1000
    );

    let savedOrder;

    // 4. Reserve all stock and save the pending order atomically.
    await session.withTransaction(async () => {
      const currentProducts = await Product.find({
        _id: { $in: productIds },
      }).session(session);

      if (currentProducts.length !== productIds.length) {
        throw new Error("One or more products no longer exist");
      }

      const currentProductMap = new Map(
        currentProducts.map((product) => [
          product._id.toString(),
          product,
        ])
      );

      let verifiedTotal = 0;
      const orderItems = [];

      for (const [productId, qty] of quantities) {
        const product = currentProductMap.get(productId);

        // Ensure the price has not changed since checkout began.
        if (product.price !== productMap.get(productId).price) {
          throw new Error(
            `Price changed for ${product.name}. Please try again.`
          );
        }

        // Atomically check and reserve stock.
        const result = await Product.updateOne(
          {
            _id: productId,
            stock: { $gte: qty },
          },
          {
            $inc: { stock: -qty },
          },
          { session }
        );

        if (result.modifiedCount !== 1) {
          throw new Error(
            `Insufficient stock for ${product.name}`
          );
        }

        orderItems.push({
          productId: product._id,
          name: product.name,
          price: product.price,
          qty,
        });

        verifiedTotal += product.price * qty;
      }

      if (
        Math.round(verifiedTotal * 100) !== amountInPaise
      ) {
        throw new Error("Order amount changed. Please try again.");
      }

      const createdOrders = await Order.create(
        [
          {
            items: orderItems,
            totalAmount: verifiedTotal,
            razorpayOrderId: razorpayOrder.id,
            status: "pending",
            reservationExpiresAt,
          },
        ],
        { session }
      );

      savedOrder = createdOrders[0];
    });

    // 5. Audit after successful transaction.
    try {
      await AuditLog.create({
        action: "payment",
        input: { items: savedOrder.items },
        decision: {
          razorpayOrderId: razorpayOrder.id,
          totalAmount: savedOrder.totalAmount,
        },
        reason: null,
        constraints: {
          stockMustBeAvailable: true,
          amountCalculatedByBackend: true,
          stockReservationAtomic: true,
        },
        result: "order_created",
      });
    } catch (logError) {
      console.log("Audit log write failed:", logError);
    }

    return res.status(200).json({
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });

  } catch (error) {
    console.log("Order creation failed:", error.message);

    return res.status(500).json({
      message: error.message || "Failed to create order",
    });

  } finally {
    await session.endSession();
  }
};



// POST /api/orders/verify
// Verifies the payment signature Razorpay sends back after checkout.
// This is the step that actually confirms money changed hands —
// never trust the frontend's word alone.



const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    // 1. Validate required fields.
    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        verified: false,
        message: "Missing payment details",
      });
    }

    // 2. Verify Razorpay signature.
    const body = `${razorpay_order_id}|${razorpay_payment_id}`;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    const receivedBuffer = Buffer.from(
      razorpay_signature,
      "hex"
    );

    const expectedBuffer = Buffer.from(
      expectedSignature,
      "hex"
    );

    const isValid =
      /^[a-fA-F0-9]{64}$/.test(razorpay_signature) &&
      receivedBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(
        expectedBuffer,
        receivedBuffer
      );

    if (!isValid) {
      return res.status(400).json({
        verified: false,
        message: "Payment signature verification failed",
      });
    }

    // 3. Find the existing order.
    const existingOrder = await Order.findOne({
      razorpayOrderId: razorpay_order_id,
    });

    if (!existingOrder) {
      return res.status(404).json({
        verified: false,
        message: "Order not found",
      });
    }

    // 4. Handle repeated successful verification.
    if (existingOrder.status === "paid") {
      if (
        existingOrder.razorpayPaymentId === razorpay_payment_id
      ) {
        return res.status(200).json({
          verified: true,
          message: "Payment already verified",
          orderId: razorpay_order_id,
        });
      }

      return res.status(409).json({
        verified: false,
        message: "Order has already been paid",
      });
    }

    // 5. Fetch payment details directly from Razorpay.
    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (payment.order_id !== razorpay_order_id) {
      return res.status(400).json({
        verified: false,
        message: "Payment does not belong to this order",
      });
    }

    const expectedAmount = Math.round(
      existingOrder.totalAmount * 100
    );

    if (
      payment.amount !== expectedAmount ||
      payment.currency !== "INR"
    ) {
      return res.status(400).json({
        verified: false,
        message: "Payment amount mismatch",
      });
    }

    if (payment.status !== "captured") {
      return res.status(409).json({
        verified: false,
        message: `Payment is not captured. Current status: ${payment.status}`,
      });
    }

    // 6. Try to mark the order as paid.
    // The reservation must still be valid.
    const now = new Date();

    const updatedOrder = await Order.findOneAndUpdate(
      {
        razorpayOrderId: razorpay_order_id,
        status: "pending",
        reservationExpiresAt: { $gt: now },
      },
      {
        $set: {
          razorpayPaymentId: razorpay_payment_id,
          status: "paid",
        },
      },
      { new: true }
    );

    if (updatedOrder) {
      // 7. Write audit log.
      try {
        await AuditLog.create({
          action: "payment",
          input: {
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
          },
          decision: {
            orderId: updatedOrder._id,
          },
          reason: null,
          constraints: {
            signatureVerified: true,
            paymentCaptured: true,
            reservationValid: true,
          },
          result: "payment_verified",
        });
      } catch (logError) {
        console.log("Audit log write failed:", logError);
      }

      return res.status(200).json({
        verified: true,
        message: "Payment verified successfully",
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
      });
    }

    // 8. The payment could not claim the pending order.
    // Check which status won the race.
    const latestOrder = await Order.findOne({
      razorpayOrderId: razorpay_order_id,
    });

    if (!latestOrder) {
      return res.status(404).json({
        verified: false,
        message: "Order not found",
      });
    }

    if (
      latestOrder.status === "paid" &&
      latestOrder.razorpayPaymentId === razorpay_payment_id
    ) {
      return res.status(200).json({
        verified: true,
        message: "Payment already verified",
        orderId: razorpay_order_id,
      });
    }

    // The expiry job may not have processed the order yet.
    if (latestOrder.status === "pending") {
      return res.status(409).json({
        verified: false,
        message: "Reservation has expired or changed. Please retry verification shortly.",
      });
    }

    // 9. Captured payment for a cancelled, expired or failed order:
    // initiate a refund instead of marking the order paid.
    if (
      ["expired", "cancelled", "failed"].includes(latestOrder.status)
    ) {
      // Claim refund processing atomically.
      // Only one request can claim a refund.
      const refundClaim = await Order.findOneAndUpdate(
        {
          _id: latestOrder._id,
          status: latestOrder.status,
          refundStatus: "not_required",
        },
        {
          $set: {
            refundStatus: "processing",
            refundAmount: latestOrder.totalAmount,
            razorpayPaymentId: razorpay_payment_id,
            refundError: null,
          },
        },
        { new: true }
      );

      if (!refundClaim) {
        const currentOrder = await Order.findById(latestOrder._id);

        return res.status(202).json({
          verified: false,
          message: "Refund is already being processed or requires reconciliation",
          refundStatus: currentOrder?.refundStatus || "unknown",
        });
      }

      // 10. Request a full refund from Razorpay.
     
// 10. Request a full refund from Razorpay.
try {
  const refund = await razorpay.payments.refund(
    razorpay_payment_id,
    {
      amount: expectedAmount,
      notes: {
        orderId: String(latestOrder._id),
        reason: "Order reservation expired or was cancelled",
      },
    }
  );

  const refundStatus =
    refund.status === "processed"
      ? "processed"
      : refund.status === "failed"
        ? "failed"
        : "processing";

  const refundUpdate = await Order.updateOne(
    {
      _id: latestOrder._id,
      refundStatus: "processing",
    },
    {
      $set: {
        razorpayRefundId: refund.id,
        refundStatus,
        refundError:
          refundStatus === "failed"
            ? "Razorpay reported refund failure"
            : null,
      },
    }
  );

  if (refundUpdate.matchedCount !== 1) {
    console.error(
      "Refund response received but database update failed:",
      refund.id
    );
  }

  try {
    await AuditLog.create({
      action: "payment",
      input: {
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
      },
      decision: {
        orderId: latestOrder._id,
        refundId: refund.id,
      },
      reason: "Captured payment for an expired or cancelled order",
      constraints: {
        signatureVerified: true,
        paymentCaptured: true,
        refundRequested: true,
      },
      result: `refund_${refundStatus}`,
    });
  } catch (logError) {
    console.log("Refund audit log failed:", logError);
  }

  return res.status(202).json({
    verified: false,
    message:
      refundStatus === "processed"
        ? "Order was not completed. Refund processed."
        : refundStatus === "failed"
          ? "Refund failed. Manual reconciliation is required."
          : "Order was not completed. Refund is being processed.",
    refundStatus,
    refundId: refund.id,
  });

} catch (refundError) {
        console.log("Razorpay refund request failed:", refundError);

        try {
          await Order.updateOne(
            {
              _id: latestOrder._id,
              refundStatus: "processing",
            },
            {
              $set: {
                refundError:
                  refundError.message ||
                  "Refund outcome unknown. Reconciliation required.",
              },
            }
          );
        } catch (dbError) {
          console.error("Failed to update refund error:", dbError);
        }

        return res.status(502).json({
          verified: false,
          message:
            "Refund outcome is uncertain. Manual reconciliation is required.",
          refundStatus: "processing",
        });
      }
    }

    return res.status(409).json({
      verified: false,
      message: "Order is not eligible for payment completion",
      orderStatus: latestOrder.status,
    });

  } catch (error) {
    console.log("Payment verification failed:", error);

    return res.status(500).json({
      verified: false,
      message: "Verification failed",
    });
  }
};










const cancelOrder = async (req, res) => {
  let session;

  try {
    const { razorpay_order_id } = req.body;

    if (!razorpay_order_id) {
      return res.status(400).json({
        message: "Razorpay order ID is required",
      });
    }

    // 1. Check payment records directly with Razorpay.
    const paymentResponse = await razorpay.orders.fetchPayments(
      razorpay_order_id
    );

    const payments = paymentResponse.items || [];

    const activePayment = payments.find((payment) =>
      ["authorized", "captured"].includes(payment.status)
    );

    // Do not release stock if payment is authorized or captured.
    if (activePayment) {
      return res.status(409).json({
        message:
          "Payment has been authorized or captured. Cancellation cannot proceed through this endpoint.",
        paymentStatus: activePayment.status,
      });
    }

    // 2. Start MongoDB transaction.
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      // Atomically claim the pending order for cancellation.
      const order = await Order.findOneAndUpdate(
        {
          razorpayOrderId: razorpay_order_id,
          status: "pending",
        },
        {
          $set: { status: "cancelled" },
        },
        {
          new: true,
          session,
        }
      );

      if (!order) {
        throw new Error("ORDER_NOT_PENDING");
      }

      // 3. Restore reserved stock.
      for (const item of order.items) {
        const result = await Product.updateOne(
          { _id: item.productId },
          { $inc: { stock: item.qty } },
          { session }
        );

        if (result.matchedCount !== 1) {
          throw new Error("PRODUCT_NOT_FOUND");
        }
      }
    });

    return res.status(200).json({
      message: "Order cancelled and stock restored",
    });

  } catch (error) {
    if (
      error.message === "ORDER_NOT_PENDING" ||
      error.message === "PRODUCT_NOT_FOUND"
    ) {
      return res.status(409).json({
        message:
          error.message === "ORDER_NOT_PENDING"
            ? "Order not found or is no longer pending"
            : "A reserved product could not be found",
      });
    }

    console.log("Order cancellation failed:", error);

    return res.status(500).json({
      message: "Cancellation failed. Stock was not intentionally released.",
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};


export { createOrder, verifyPayment, cancelOrder };