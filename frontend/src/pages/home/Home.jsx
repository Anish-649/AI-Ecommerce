
import Hero from "./hero/Hero";
import Category from "./category/Category";
import LatestProducts from "./latestProducts/LatestProducts";

function Home({ onOpenAssistant }) {
  return (
    <>
      <Hero onOpenAssistant={onOpenAssistant} />
      <Category />
      <LatestProducts />
    </>
  );
}

export default Home;
