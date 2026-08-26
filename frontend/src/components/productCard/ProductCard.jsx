import "./productCard.css";

function ProductCard({ product }) {
    return (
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
                </div>

            </div>

        </div>
    );
}

export default ProductCard;