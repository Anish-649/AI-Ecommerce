import "./navbar.css";
import {
  Search,
  ShoppingCart,
  ChevronDown,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../../pages/context/CartContext";


function Navbar() {
  const { cartCount } = useCart();

  return (
    <header className="navbar">
      <div className="navbar-container">

        <div className="navbar-logo">
          <Link to="/">
            <span className="logo-go">go</span>
            <span className="logo-cart">cart</span>
            <span className="logo-dot">.</span>
          </Link>
        </div>

        <nav className="navbar-menu navbar-action">

          <Link to="/" className="navbar-link">
            Home
          </Link>

          <Link to="/shop" className="navbar-link">
            Shop
          </Link>

          <Link to="/categories" className="navbar-link">
            Category
          </Link>

          <Link to="/new-arrivals" className="navbar-link">
            New Arrival
          </Link>

        </nav>

        <div className="navbar-actions">

          <div className="navbar-search">
            <Search size={17} strokeWidth={2} />

            <input
              type="text"
              placeholder="Search products"
            />
          </div>

          <Link to="/cart" className="navbar-cart">
            <ShoppingCart size={17} strokeWidth={2} />

            <span className="navbar-cart-count">
              {cartCount}
            </span>

            <span className="navbar-cart-text">
              Cart
            </span>

            <ChevronDown
              size={10}
              className="navbar-cart-arrow"
            />
          </Link>

          <button className="navbar-login-button">
            Login
          </button>

        </div>

      </div>
    </header>
  );
}

export default Navbar;