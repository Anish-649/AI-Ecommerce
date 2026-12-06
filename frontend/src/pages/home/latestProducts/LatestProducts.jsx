import { useEffect, useState } from "react";
import ProductCard from "../../../components/productCard/ProductCard";
import "./latestProducts.css";
import API_URL from "../../../services/api";

function LatestProducts() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    async function getProducts() {
      try {
        const response = await fetch(
          `${API_URL}/api/products`
        );

        const data = await response.json();

        console.log(data);

        setProducts(data);
      } catch (error) {
        console.log("Failed to fetch products:", error);
      }
    }

    getProducts();
  }, []);

  const latestProducts = products.slice(0, 8);

  function handleViewMore() {
    window.location.href = "/shop";
  }

  return (
    <section className="latest-products-section">

      <div className="latest-products-heading">
        <h2>Latest Products</h2>

        <div className="latest-products-info">
          <p>
            Showing {latestProducts.length} of {products.length} products
          </p>

          <button
            className="view-more-button"
            onClick={handleViewMore}
          >
            View more →
          </button>
        </div>
      </div>

      <div className="latest-products-grid">
        {latestProducts.map((product) => (
          <ProductCard
            key={product._id}
            product={product}
          />
        ))}
      </div>

    </section>
  );
}

export default LatestProducts;