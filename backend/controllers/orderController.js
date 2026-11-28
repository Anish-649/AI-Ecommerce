import Razorpay from "razorpay";
import crypto from "crypto";
import Order from "../models/Order.js";
import AuditLog from "../models/AuditLog.js";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});


// POST /api/orders/create
// Creates a Razorpay order in test mode for the given cart total.
const createOrder = async (req, res) => {
  try {

    const { amount } = req.body;

    // Bound: never trust a zero, negative, or missing amount
    if (!amount || amount <= 0) {
      return res.status(400).json({
        message: "Invalid amount",
      });
    }

    const options = {
      amount: Math.round(amount * 100), // Razorpay expects paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    console.log("Razorpay order created:", order.id, "for amount", amount);

    try {
      await AuditLog.create({
        action: "payment",
        input: { amount },
        decision: { razorpayOrderId: order.id },
        reason: null,
        constraints: { amountMustBePositive: true },
        result: "order_created",
      });
    } catch (logError) {
      console.log("Audit log write failed (order_created):", logError);
    }

    return res.status(200).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });

  } catch (error) {

    console.log("Razorpay order creation failed:", error);

    return res.status(500).json({
      message: "Failed to create order",
    });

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
      cartItems,
      amount,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        verified: false,
        message: "Missing payment details",
      });
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest("hex");

    const isValid = expectedSignature === razorpay_signature;

    if (!isValid) {
      console.log("Payment verification FAILED for order:", razorpay_order_id);

      try {
        await AuditLog.create({
          action: "payment",
          input: { razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id },
          decision: null,
          reason: "Signature verification failed",
          constraints: { signatureMustMatch: true },
          result: "failed",
        });
      } catch (logError) {
        console.log("Audit log write failed (verification failed):", logError);
      }

      return res.status(400).json({
        verified: false,
        message: "Payment verification failed",
      });
    }

    console.log("Payment verified successfully:", razorpay_payment_id);

    // Persist the order now that the signature is confirmed genuine.
    // This never runs on an unverified or failed payment — the Order
    // collection only ever contains money that Razorpay has confirmed.
    try {

      const order = await Order.create({
        items: (cartItems || []).map((item) => ({
          productId: item._id,
          name: item.name,
          price: item.price,
          qty: item.qty || 1,
        })),
        totalAmount: amount || 0,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        status: "paid",
      });

      console.log("Order saved:", order._id);

    } catch (saveError) {

      // The payment itself is genuinely verified at this point —
      // a DB hiccup saving the record shouldn't tell the customer
      // their payment failed. Log it and still confirm verification.
      console.log("Order save failed (payment still verified):", saveError);

    }

    try {
      await AuditLog.create({
        action: "payment",
        input: { razorpayOrderId: razorpay_order_id, amount },
        decision: { razorpayPaymentId: razorpay_payment_id },
        reason: "Signature matched expected value",
        constraints: { signatureMustMatch: true },
        result: "success",
      });
    } catch (logError) {
      console.log("Audit log write failed (verification success):", logError);
    }

    return res.status(200).json({
      verified: true,
      message: "Payment verified successfully",
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
    });

  } catch (error) {

    console.log("Verification error:", error);

    return res.status(500).json({
      verified: false,
      message: "Verification failed",
    });

  }
};


export { createOrder, verifyPayment };