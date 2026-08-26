import Hero from "./hero/Hero";
import Category from "./category/Category";
import LatestProducts from "./latestProducts/LatestProducts";

function Home() {
  return (
    <>
      <Hero />
      <Category />
      <LatestProducts />
    </>
  );
}

export default Home;