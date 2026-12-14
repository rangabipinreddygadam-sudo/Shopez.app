import { Heart, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);
}

function ProductCard({ product }) {
  const { wishlist, addToCart, toggleWishlist } = useStore();
  const productId = product._id || product.id;
  const saved = wishlist.some((item) => (item._id || item.id) === productId);

  return (
    <article className="product-card">
      <Link className="product-card__image" to={`/product/${productId}`}>
        <img src={product.image} alt={product.title} loading="lazy" />
        <span className="product-card__discount">{product.discount}% OFF</span>
        {product.badges?.[0] && <span className="product-card__badge">{product.badges[0]}</span>}
      </Link>
      <button type="button" className={saved ? 'wishlist-button is-active' : 'wishlist-button'} onClick={() => toggleWishlist(product)} aria-label="Toggle wishlist">
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
      </button>
      <div className="product-card__body">
        <small>{product.brand}</small>
        <h3><Link to={`/product/${productId}`}>{product.title}</Link></h3>
        <div className="product-card__rating">
          <span>{product.rating} <Star size={12} fill="currentColor" /></span>
          <small>{product.reviews.toLocaleString('en-IN')}</small>
        </div>
        <div className="product-card__price">
          <strong>{formatPrice(product.price)}</strong>
          <del>{formatPrice(product.originalPrice)}</del>
        </div>
        <p>{product.delivery}</p>
        <button type="button" className="add-cart-button" onClick={() => addToCart(product)}>Add to cart</button>
      </div>
    </article>
  );
}

export default ProductCard;
