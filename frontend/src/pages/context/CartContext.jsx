import { createContext, useContext, useState } from "react";

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState([]);

  function addToCart(product, quantity = 1) {
    const stock = Number(product.stock ?? 0);
    const requestedQuantity = Number(quantity);

    // Reject invalid stock or quantity
    if (
      !Number.isFinite(stock) ||
      stock <= 0 ||
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity <= 0
    ) {
      return false;
    }

    const existing = cartItems.find(
      (item) => item._id === product._id
    );

    // Prevent quantity from exceeding available stock
    if (
      (existing ? existing.qty : 0) + requestedQuantity > stock
    ) {
      return false;
    }

    if (existing) {
      setCartItems((prev) =>
        prev.map((item) =>
          item._id === product._id
            ? { ...item, qty: item.qty + requestedQuantity }
            : item
        )
      );
    } else {
      setCartItems((prev) => [
        ...prev,
        { ...product, qty: requestedQuantity }
      ]);
    }

    return true;
  }

  function removeFromCart(productId) {
    setCartItems((prev) =>
      prev.filter((item) => item._id !== productId)
    );
  }
  function clearCart() {
    setCartItems([]);
  }

  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);

  const cartTotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        removeFromCart,
        cartCount,
        cartTotal,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
