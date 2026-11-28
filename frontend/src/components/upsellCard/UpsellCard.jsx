import "./upsellCard.css";

function UpsellCard({
  product,
  onAddToCart,
  onNoThanks,
}) {
  if (!product) return null;

  return (
    <section className="upsell-section">

      <div className="upsell-header">

        <div className="upsell-ai-icon">
          ✨
        </div>

        <div>
          <p className="upsell-agent-title">
            QIRA AI SHOPPING AGENT
          </p>

          <h3>Suggested Add-on</h3>
        </div>

      </div>


      <div className="upsell-label">
        Made for your cart
      </div>


      <div className="upsell-content">

        <div className="upsell-product">

          <div className="upsell-image">
            <img
              src={product.image}
              alt={product.name}
            />
          </div>


          <div className="upsell-product-info">

            <h4>
              {product.name}
            </h4>

            <p className="upsell-price">
              ₹{product.price.toLocaleString("en-IN")}
            </p>

            <p className="upsell-reason">
              {product.reason ||
                "Suggested based on your current cart."}
            </p>

          </div>

        </div>


        <div className="upsell-actions">

          <button
            className="upsell-add-button"
            onClick={() => onAddToCart(product)}
          >
            + Add for ₹
            {product.price.toLocaleString("en-IN")}
          </button>


          <button
            className="upsell-no-button"
            onClick={onNoThanks}
          >
            No thanks
          </button>

        </div>

      </div>


      <div className="upsell-bounds">

        <span>
          ✓ Budget protected: Under ₹
          {product.bounds?.maxPrice ?? 300}
        </span>

        <span>
          ✓ {product.bounds?.maxSuggestions ?? 1} suggestion only
        </span>

      </div>

    </section>
  );
}

export default UpsellCard;