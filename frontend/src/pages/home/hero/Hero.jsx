
import "./hero.css";

function Hero({ onOpenAssistant }) {
    return (
        <section className="hero">
            <div className="hero-card">

                {/* Left Content */}
                <div className="hero-content">

                    <div className="hero-badge">
                        <span>▦</span>
                        Smart Shopping
                    </div>

                    <h1>
                        Discover Your
                        <br />
                        Perfect Products.
                    </h1>

                    <div className="hero-description">
                        <span className="hero-number">01</span>

                        <div>
                            <h3>Shopping Made Smarter</h3>
                            <p>
                                Find the right products, compare prices,
                                and discover recommendations with your
                                personal AI shopping assistant.
                            </p>
                        </div>
                    </div>

                    <button
                        className="hero-button"
                        onClick={() => {
                            console.log("HERO BUTTON CLICKED");
                            onOpenAssistant();
                        }}>
                        Try AI Assistant
                        <span>↗</span>
                </button>

                <div className="hero-footer">
                    <span>Discover</span>
                    <span>Compare</span>
                    <span>Shop Smarter</span>
                </div>

            </div>

            {/* Right Product Image */}
            <div className="hero-image">
                <img
                    src="/images/headphones.png"
                    alt="Wireless headphones"
                />

                <div className="hero-ai-note">
                    ✦ Recommended by AI
                </div>
            </div>

        </div>
        </section >
    );
}

export default Hero;
