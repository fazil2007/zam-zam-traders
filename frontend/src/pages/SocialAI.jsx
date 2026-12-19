import React from "react";
import { Link } from "react-router-dom";
import "./SocialAI.css";

function SocialAI() {
  return (
    <main className="social-ai">

      {/* HEADER */}
      <section className="social-ai-header">
        <h1>📱 Zam Zam Social AI</h1>

        <p>
          Manage your Instagram marketing, create promotional
          content, and grow your business in one place.
        </p>
      </section>

      {/* INSTAGRAM MARKETING TOOLS */}
      <section className="social-ai-section">

        <h2>Instagram Marketing Tools</h2>

        <p className="social-ai-description">
          Choose a tool to manage your shop's social media marketing.
        </p>

        <div className="social-ai-grid">

          {/* POST GENERATOR */}
          <div className="social-ai-card">
            <div className="social-ai-icon">🎨</div>

            <h2>AI Post Generator</h2>

            <p>
              Create attractive promotional posts for cement,
              steel, tiles, doors, paints, and other products.
            </p>

            <Link
              to="/admin/social-ai/post-generator"
              className="social-ai-action-link"
            >
              Generate Post →
            </Link>
          </div>

          {/* REEL GENERATOR */}
          <div className="social-ai-card">
            <div className="social-ai-icon">🎬</div>

            <h2>AI Reel Generator</h2>

            <p>
              Generate creative Instagram reel ideas,
              video scripts, and promotional content.
            </p>

            <button type="button">
              Generate Reel →
            </button>
          </div>

          {/* INSTAGRAM ANALYTICS */}
          <div className="social-ai-card">
            <div className="social-ai-icon">📊</div>

            <h2>Instagram Analytics</h2>

            <p>
              Track Instagram views, likes, comments,
              reach, followers, and engagement.
            </p>

            <button type="button">
              View Analytics →
            </button>
          </div>

          {/* TRENDING PRODUCTS */}
          <div className="social-ai-card">
            <div className="social-ai-icon">🔥</div>

            <h2>Trending Products</h2>

            <p>
              Discover popular products and get ideas
              about what to promote on Instagram.
            </p>

            <button type="button">
              Explore Trends →
            </button>
          </div>

        </div>
      </section>

      {/* MARKETING TIPS */}
      <section className="social-ai-tips">

        <h2>💡 Marketing Ideas</h2>

        <p>
          Use Instagram to showcase new arrivals, product
          demonstrations, customer projects, special offers,
          and shop updates.
        </p>

      </section>

    </main>
  );
}

export default SocialAI;
