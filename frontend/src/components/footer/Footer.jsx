import "./footer.css";

function Footer() {
  return (
    <footer className="footer">

      <div className="footer-content">

        {/* Brand Section */}
        <div className="footer-brand">

          <h2>
            <span>go</span>cart+
          </h2>

          <p>
            AI-powered shopping that helps you
            find the right products and make
            better choices.
          </p>

          <div className="footer-ai">
            <span>✨</span>
            <p>Powered by AI Shopping Agent</p>
          </div>

        </div>


        {/* Shop Section */}
        <div className="footer-links">

          <h3>Shop</h3>

          <a href="/shop">All Products</a>
          <a href="/categories">Categories</a>
          <a href="/shop">New Arrivals</a>
          <a href="/shop">Best Sellers</a>

        </div>


        {/* Company Section */}
        <div className="footer-links">

          <h3>Company</h3>

          <a href="/about">About Us</a>
          <a href="/contact">Contact</a>
          <a href="/how-it-works">How It Works</a>

        </div>


        {/* Support Section */}
        <div className="footer-links">

          <h3>Support</h3>

          <a href="/help">Help Center</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms & Conditions</a>

        </div>

      </div>


      {/* Bottom Footer */}

      <div className="footer-bottom">

        <p>
          © 2026 GoCart. All rights reserved.
        </p>

        <div className="footer-bottom-links">
          <a href="/privacy">Privacy</a>
          <a href="/terms">Terms</a>
        </div>

      </div>

    </footer>
  );
}

export default Footer;