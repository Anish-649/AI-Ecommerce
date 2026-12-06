
import { useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";

import Footer from "./components/footer/Footer";
import Navbar from "./components/navbar/Navbar";

import Home from "./pages/home/Home";
import Shop from "./pages/shop/Shop";
import Cart from "./pages/cart/Cart";
import ProductDetail from "./pages/productDetail/ProductDetails";
import AgentLog from "./pages/agentLog/AgentLog";

import ShoppingAssistant from "./components/ai/ShoppingAssistant";

function App() {
  const location = useLocation();
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);

  function handleToggle() {
    setIsAssistantOpen((previous) => !previous);
  }

  function handleClose() {
    setIsAssistantOpen(false);
  }

  return (
    <>
      <Navbar />

      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route
            path="/"
            element={
              <Home
                onOpenAssistant={() => setIsAssistantOpen(true)}
              />
            }
          />
          <Route path="/shop" element={<Shop />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/agent-log" element={<AgentLog />} />
        </Routes>
      </AnimatePresence>

      <Footer />

      <ShoppingAssistant
        isOpen={isAssistantOpen}
        onToggle={handleToggle}
        onClose={handleClose}
      />
    </>
  );
}

export default App;
