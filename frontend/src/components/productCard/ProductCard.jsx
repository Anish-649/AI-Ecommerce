import "./productCard.css";
import { Link } from "react-router-dom";
import { useCart } from "../../pages/context/CartContext.jsx";
function ProductCard({ product }) {
    const { addToCart } = useCart();
    return (
        <Link
            to={`/product/${product._id}`}
            className="product-card-link"
        >
            <div className="product-card">

                <div className="product-image">
                    <img
                        src={product.image}
                        alt={product.name}
                    />
                </div>


                <div className="product-details">

                    <div className="product-name-price">
                        <h3>{product.name}</h3>

                        <p>₹{product.price.toLocaleString("en-IN")}</p>
                    </div>


                    <div className="product-rating">
                        {"★".repeat(product.rating)}

                        <button
                            className="add-to-cart-button"
                            onClick={() => addToCart(product)}
                        >
                            +
                        </button>
                    </div>
                </div>

            </div>
        </Link>
    );
}

export default ProductCard;