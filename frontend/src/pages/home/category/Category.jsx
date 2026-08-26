import "./category.css";

const categories = [
  {
    name: "Men",
    products: 20,
    image: "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=500",
  },
  {
    name: "Women",
    products: 20,
    image: "https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?w=500",
  },
  {
    name: "Electronics",
    products: 25,
    image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=500",
  },
  {
    name: "Shoes",
    products: 15,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
  },
];

function Category() {
  return (
    <section className="category-section">

      {/* Heading */}
      <div className="category-heading">
        <h2>Shop by Category</h2>

        <div className="category-info">
          <p>Find the products you love</p>

          <button className="view-more">
            View more →
          </button>
        </div>
      </div>

      {/* Category Cards */}
      <div className="category-list">

        {categories.map((category) => (
          <div className="category-card" key={category.name}>

            <div className="category-image">
              <img
                src={category.image}
                alt={category.name}
              />
            </div>

            <h3>{category.name}</h3>

          

          </div>
        ))}

      </div>

    </section>
  );
}

export default Category;