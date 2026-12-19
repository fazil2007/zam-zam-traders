import { Link } from "react-router-dom";

const categoryImages = {
  cement: "/images/category-cement.jpg",
  steel: "/images/steel-premium.jpg",
  tiles: "/images/tiles-premium.jpg",
  paint: "/images/wall-paint.jpg",
  door: "/images/flush-door.jpg",
  hardware: "/images/steel-premium.jpg",
  electrical: "/images/electrical-wire.jpg",
  plumbing: "/images/plumbing-premium.jpg",
};

function CategoryCard({ category }) {
  const name = category.category_name || "";
  const key = Object.keys(categoryImages).find((item) =>
    name.toLowerCase().includes(item)
  );
  const image = key ? categoryImages[key] : "/images/category-cement.jpg";

  return (
    <article className="category-card category-card-premium">
      <div className="category-card-image">
        <img src={image} alt={`${name} building materials`} loading="lazy" />
      </div>
      <div className="category-card-info">
        <h3>{name}</h3>
        <Link
          to={`/products?category=${encodeURIComponent(name)}`}
          className="category-button"
        >
          View Products <span>→</span>
        </Link>
      </div>
    </article>
  );
}

export default CategoryCard;
