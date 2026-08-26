import "./hero.css";

function Hero() {
    return (
        <section className="hero">
            <div className="hero-card">

                {/* Top Badge */}
                <div className="hero-badge">
                    <span className="badge-label">AI AGENT</span>
                    <span className="badge-text">
                        Intelligent Shopping Assistant
                    </span>
                    <span className="badge-arrow">→</span>
                </div>

                {/* Main Content */}
                <div className="hero-content">
                    <h1>
                        Shop smarter with
                        <br />
                        <span>AI that understands you.</span>
                    </h1>

                    <div className="hero-powered">
                        <p>POWERED BY</p>
                        <h2>AGENTIC AI</h2>
                    </div>

                    <button className="hero-button">
                        TALK TO AI AGENT
                    </button>
                </div>

                {/* AI Agent Image */}
                <div className="hero-image">
                    <div className="ai-circle">AI</div>
                    <div className="robot">🤖</div>
                </div>

            </div>
        </section>
    );
}

export default Hero;