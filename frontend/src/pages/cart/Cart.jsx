import { useState } from "react";
import { useCart } from "../../pages/context/CartContext";
import "./cart.css";

function Cart() {
  const { cartItems, removeFromCart, cartTotal, clearCart } = useCart();

  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null);
  // paymentStatus: null | "success" | "failed" | "cancelled"


  async function handleCheckout() {
    setIsProcessing(true);
    setPaymentStatus(null);
    let paymentVerificationStarted = false;

    try {
      // 1. Create order on the backend
      const orderResponse = await fetch(
        "http://localhost:5000/api/orders/create",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: cartItems.map((item) => ({
              productId: item._id,
              qty: item.qty,
            })),
          }),
        }
      );

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        console.log("Order creation failed:", orderData);
        setPaymentStatus("failed");
        setIsProcessing(false);
        return;
      }

      // 2. Cancel reservation and write audit log when checkout is dismissed
      async function cancelReservation(reason, result) {
        try {
          const cancelResponse = await fetch(
            "http://localhost:5000/api/orders/cancel",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: orderData.orderId,
              }),
            }
          );

          const cancelData = await cancelResponse.json();

          if (!cancelResponse.ok) {
            console.log(
              "Reservation cancellation was not completed:",
              cancelData
            );
          } else {
            console.log("Reservation cancelled and stock restored.");
          }
        } catch (error) {
          console.log("Cancellation request failed:", error);
        }

        fetch("http://localhost:5000/api/audit/log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "payment",
            input: {
              amount: cartTotal,
              razorpayOrderId: orderData.orderId,
            },
            result,
            reason,
          }),
        }).catch((err) => console.log("Audit log request failed:", err));
      }

      // 3. Configure Razorpay Checkout
      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "AI Commerce",
        description: "Order Payment",
        order_id: orderData.orderId,

        // 4. Verify payment on the backend

        handler: async function (response) {
          paymentVerificationStarted = true;


          try {
            const verifyResponse = await fetch(
              "http://localhost:5000/api/orders/verify",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            if (verifyResponse.ok && verifyData.verified) {
              setPaymentStatus("success");
              clearCart();
            } else {
              console.log("Payment verification failed:", verifyData);
              setPaymentStatus("failed");
            }
          } catch (error) {
            console.log("Verification request failed:", error);
            setPaymentStatus("failed");
          } finally {
            setIsProcessing(false);
          }
        },

        // 5. Cancel reservation only when checkout is closed
        modal: {
          ondismiss: async function () {
            setIsProcessing(false);

            if (paymentVerificationStarted) {
              return;
            }

            setPaymentStatus("cancelled");

            await cancelReservation(
              "User closed the checkout popup before completing payment",
              "cancelled"
            );
          },
        },

        theme: {
          color: "#0f766e",
        },
      };



      const razorpayInstance = new window.Razorpay(options);

      // 6. A failed payment attempt may still be retried.
      // Do not cancel the reservation here.
      razorpayInstance.on("payment.failed", function (response) {
        setPaymentStatus("failed");

        fetch("http://localhost:5000/api/audit/log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "payment",
            input: {
              amount: cartTotal,
              razorpayOrderId: orderData.orderId,
            },
            result: "failed",
            reason:
              response?.error?.description || "Payment attempt failed",
          }),
        }).catch((err) => console.log("Audit log request failed:", err));
      });

      // 7. Open checkout
      razorpayInstance.open();

    } catch (error) {
      console.log("Checkout failed:", error);
      setPaymentStatus("failed");
      setIsProcessing(false);
    }
  }




  if (cartItems.length === 0 && paymentStatus !== "success") {
    return (
      <section className="cart-section">
        <h1>Your Cart</h1>
        <p>Your cart is empty.</p>
      </section>
    );
  }

  if (paymentStatus === "success") {
    return (
      <section className="cart-section">
        <h1>Payment Successful</h1>
        <p>Your order has been placed. Thank you!</p>
      </section>
    );
  }

  return (
    <section className="cart-section">
      <h1>Your Cart</h1>

      <div className="cart-items">
        {cartItems.map((item) => (
          <div className="cart-item" key={item._id}>
            <img src={item.image} alt={item.name} />

            <div className="cart-item-details">
              <h3>{item.name}</h3>
              <p>₹{item.price.toLocaleString("en-IN")} × {item.qty}</p>
            </div>

            <button className="cart-remove-btn" onClick={() => removeFromCart(item._id)}>
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="cart-total">
        <h2>Total: ₹{cartTotal.toLocaleString("en-IN")}</h2>
      </div>

      {paymentStatus === "failed" && (
        <p className="cart-payment-error">
          Payment failed or could not be verified. Please try again.
        </p>
      )}

      {paymentStatus === "cancelled" && (
        <p className="cart-payment-error">
          Payment was cancelled. Your cart is unchanged — try again whenever you're ready.
        </p>
      )}

      <button
        className="cart-checkout-button"
        onClick={handleCheckout}
        disabled={isProcessing}
      >
        {isProcessing ? "Processing..." : "Checkout"}
      </button>
    </section>
  );
}

export default Cart;