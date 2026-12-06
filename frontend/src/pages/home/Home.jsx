
import { useState } from "react";
import Hero from "./hero/Hero";
import Category from "./category/Category";
import LatestProducts from "./latestProducts/LatestProducts";
import ShoppingAssistant from "../../components/ai/ShoppingAssistant";


function Home() {
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  console.log("Home assistant state:", isAssistantOpen);

  return (
    <>
      <Hero onOpenAssistant={() => setIsAssistantOpen(true)} />
      <Category />
      <LatestProducts />

      <ShoppingAssistant
        isOpen={isAssistantOpen}
        onToggle={() => setIsAssistantOpen(previous => !previous)}
        onClose={() => setIsAssistantOpen(false)}
      />
    </>
  );
}

export default Home;
