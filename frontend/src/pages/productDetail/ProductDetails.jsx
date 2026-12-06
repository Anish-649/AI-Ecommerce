import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ShoppingCart, Sparkles } from "lucide-react";

import { useCart } from "../../pages/context/CartContext";
import UpsellCard from "../../components/upsellCard/UpsellCard";
import API_URL from "../../services/api";

import "./productDetail.css";


function ProductDetail() {
    const { id } = useParams();

    const { addToCart, cartItems } = useCart();

    const [product, setProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [upsellProduct, setUpsellProduct] = useState(null);
    const [loading, setLoading] = useState(true);


    // Get product details

    useEffect(() => {

        async function getProduct() {

            try {

                const response = await fetch(
                    `${API_URL}/api/products/${id}`
                );

                const data = await response.json();

                setProduct(data);

            } catch (error) {

                console.log("Failed to get product:", error);

            } finally {

                setLoading(false);

            }

        }

        getProduct();

    }, [id]);


    // Quantity decrease

    function decreaseQuantity() {

        if (quantity > 1) {
            setQuantity(quantity - 1);
        }

    }


    // Quantity increase

    function increaseQuantity() {

        if (product && quantity < product.stock) {
            setQuantity(quantity + 1);
        }

    }


    // Add to Cart + AI Upsell
    async function handleAddToCart() {

        if (!product) return;

        // 1. Add main product
        addToCart(product, quantity);


        // 2. Create cart for recommendation
        const updatedCart = [
            ...cartItems,
            {
                ...product,
                quantity: quantity,
            },
        ];


        try {

            const response = await fetch(
                `${API_URL}/api/upsell`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        cartItems: updatedCart,
                    }),
                }
            );


            const data = await response.json();

            console.log("UPSELL RESPONSE:", data);


            // ⭐ Carry the agent's actual reason + bounds through,
            // don't just keep the product — the reason IS the
            // explainability feature.

            if (data.suggestion) {

                setUpsellProduct({
                    ...data.suggestion,
                    reason: data.reason,
                    bounds: data.bounds,
                });

            } else {

                // No eligible upsell — this is a legitimate, bounded
                // outcome, not an error. Surface it instead of silently
                // doing nothing.
                setUpsellProduct(null);
                console.log("No upsell shown:", data.message);

            }

        } catch (error) {

            console.log(
                "Upsell failed:",
                error
            );

        }

    }


    // Add suggested product

    function handleUpsellAdd() {

        if (!upsellProduct) return;

        addToCart(upsellProduct, 1);

        setUpsellProduct(null);

    }


    // Loading

    if (loading) {

        return (
            <div className="product-loading">
                Loading product...
            </div>
        );

    }


    // Product not found

    if (!product) {

        return (
            <div className="product-loading">
                Product not found
            </div>
        );

    }


    return (

        <main className="product-detail-page">


            {/* Main Product Section */}

            <section className="product-main-section">


                {/* Product Image */}

                <div className="product-detail-image-container">

                    <img
                        src={product.image}
                        alt={product.name}
                        className="product-detail-image"
                    />

                </div>



                {/* Product Information */}

                <div className="product-detail-info">


                    <p className="product-detail-category">

                        {product.category}

                    </p>


                    <h1>

                        {product.name}

                    </h1>



                    {/* Rating */}

                    <div className="product-detail-rating">

                        <span className="stars">

                            ★ {product.rating}

                        </span>

                    </div>



                    {/* Price */}

                    <div className="product-detail-price">

                        ₹{product.price.toLocaleString("en-IN")}

                    </div>



                    {/* Description */}

                    <p className="product-detail-description">

                        {product.description}

                    </p>



                    {/* Stock */}

                    <div
                        className={
                            product.stock > 0
                                ? "product-stock available"
                                : "product-stock unavailable"
                        }
                    >

                        {product.stock > 0
                            ? `● In Stock (${product.stock} available)`
                            : "Out of Stock"
                        }

                    </div>



                    {/* Quantity */}

                    <div className="quantity-section">

                        <p>Quantity</p>


                        <div className="quantity-control">

                            <button
                                onClick={decreaseQuantity}
                            >
                                −
                            </button>


                            <span>
                                {quantity}
                            </span>


                            <button
                                onClick={increaseQuantity}
                            >
                                +
                            </button>

                        </div>

                    </div>



                    {/* Buttons */}

                    <div className="product-action-buttons">


                        <button
                            className="product-add-button"
                            onClick={handleAddToCart}
                            disabled={product.stock === 0}
                        >
                            Add to Cart
                        </button>



                        <button
                            className="product-buy-button"
                        >

                            Buy Now

                        </button>


                    </div>



                    {/* Ask AI Button */}

                    <button
                        className="ask-ai-button"
                    >

                        <Sparkles size={15} />

                        Ask AI About This Product

                    </button>


                </div>

            </section>



            {/* AI Upsell */}

            <UpsellCard
                product={upsellProduct}
                onAddToCart={handleUpsellAdd}
                onNoThanks={() => setUpsellProduct(null)}
            />



            {/* Product Tabs */}

            <section className="product-extra-section">


                <div className="product-tabs">

                    <button>
                        Product Specifications
                    </button>


                    <button>
                        Customer Reviews
                    </button>


                    <button>
                        Related Products
                    </button>

                </div>



                <div className="product-specifications">

                    <div>

                        <span>Category</span>

                        <strong>
                            {product.category}
                        </strong>

                    </div>


                    <div>

                        <span>Rating</span>

                        <strong>
                            {product.rating} / 5
                        </strong>

                    </div>


                    <div>

                        <span>Availability</span>

                        <strong>

                            {product.stock > 0
                                ? "In Stock"
                                : "Out of Stock"
                            }

                        </strong>

                    </div>


                </div>

            </section>


        </main>

    );

}


export default ProductDetail;