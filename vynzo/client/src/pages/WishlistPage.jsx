import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

const formatPrice = (price) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(price);

function WishlistPage() {
  const { wishlist, toggleWishlist, moveWishlistToCart } = useStore();

  if (wishlist.length === 0) {
    return (
      <div className="cart-empty">
        <div><Heart size={44} /></div>
        <h1>Your wishlist is empty</h1>
        <p>Save products you want to revisit later.</p>
        <Link to="/products">Explore products</Link>
      </div>
    );
  }

  return (
    <div className="wishlist-page">
      <div className="container">
        <div className="cart-heading"><div><small>Saved by you</small><h1>My wishlist</h1></div><span>{wishlist.length} {wishlist.length === 1 ? 'item' : 'items'}</span></div>
        <div className="wishlist-grid">
          {wishlist.map((product) => (
            <article className="wishlist-card" key={product._id || product.id}>
              <Link to={`/product/${product._id || product.id}`} className="wishlist-card__image">
                <img src={product.image} alt={product.title} />
              </Link>
              <button type="button" className="wishlist-card__remove" aria-label="Remove from wishlist" onClick={() => toggleWishlist(product)}><Trash2 size={16} /></button>
              <div>
                <small>{product.brand}</small>
                <h2>{product.title}</h2>
                <div className="wishlist-card__price"><strong>{formatPrice(product.price)}</strong><del>{formatPrice(product.originalPrice)}</del></div>
                <p className={product.inStock ? 'in-stock' : 'out-of-stock'}>{product.inStock ? 'In stock' : 'Currently unavailable'}</p>
                <button type="button" disabled={!product.inStock} onClick={() => moveWishlistToCart(product)}><ShoppingBag size={16} />Move to cart</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export default WishlistPage;
