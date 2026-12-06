import { useEffect, useState } from "react";
import ProductCard from "../../components/productCard/ProductCard";
import "./shop.css";
import API_URL from "../../services/api";

function Shop() {
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    async function getProducts() {
      try {
        const response = await fetch(
          `${API_URL}/api/products`
        );

        const data = await response.json();

        setProducts(data);
      } catch (error) {
        console.log("Failed to fetch products:", error);
      }
    }

    getProducts();
  }, []);

  // Get unique categories from products
  const categories = [
    "all",
    ...new Set(products.map((product) => product.category)),
  ];

  // Filter products by category
  const filteredProducts =
    selectedCategory === "all"
      ? products
      : products.filter(
          (product) =>
            product.category === selectedCategory
        );

  return (
    <section className="shop-section">

      {/* Shop Header */}

      <div className="shop-header">

        <div>
          <h1>All Products</h1>

          <p>
            Showing {filteredProducts.length} products
          </p>
        </div>

      </div>


      {/* Shop Content */}

      <div className="shop-content">

        {/* Filter Sidebar */}

        <aside className="shop-filter">

          <h3>Filters</h3>


          {/* Category Filter */}

          <div className="filter-group">

            <h4>Categories</h4>

            {categories.map((category) => (

              <label
                key={category}
                className="filter-option"
              >

                <input
                  type="radio"
                  name="category"
                  value={category}
                  checked={
                    selectedCategory === category
                  }
                  onChange={() =>
                    setSelectedCategory(category)
                  }
                />

                <span>
                  {category === "all"
                    ? "All Categories"
                    : category}
                </span>

              </label>

            ))}

          </div>


          {/* Price Filter */}

          <div className="filter-group">

            <h4>Price</h4>

            <div className="price-inputs">

              <input
                type="number"
                placeholder="Min"
              />

              <input
                type="number"
                placeholder="Max"
              />

            </div>

          </div>


          {/* Rating Filter */}

          <div className="filter-group">

            <h4>Rating</h4>

            <label className="filter-option">

              <input type="checkbox" />

              <span>★★★★★</span>

            </label>


            <label className="filter-option">

              <input type="checkbox" />

              <span>★★★★ & up</span>

            </label>


            <label className="filter-option">

              <input type="checkbox" />

              <span>★★★ & up</span>

            </label>

          </div>

        </aside>


        {/* Products */}

        <div className="shop-products">

          <div className="shop-products-grid">

            {filteredProducts.map((product) => (

              <ProductCard
                key={product._id}
                product={product}
              />

            ))}

          </div>

        </div>

      </div>

    </section>
  );
}

export default Shop;