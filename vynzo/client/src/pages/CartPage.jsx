import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

const formatPrice = (price) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(price);

function CartPage() {
  const { cart, cartTotals, updateCartItem, removeCartItem } = useStore();
  const activeItems = cart.filter((item) => !item.saveForLater);
  const savedItems = cart.filter((item) => item.saveForLater);

  const renderItem = (item, saved = false) => {
    const product = item.product;
    if (!product) return null;
    const productId = product._id;
    return (
      <article className="cart-item" key={productId}>
        <Link to={`/product/${productId}`} className="cart-item__image">
          <img src={product.image} alt={product.title} />
        </Link>
        <div className="cart-item__info">
          <small>{product.brand}</small>
          <Link to={`/product/${productId}`}><h2>{product.title}</h2></Link>
          <p>Seller: {product.sellerName || 'VYNZO Marketplace'}</p>
          <div className="cart-item__price">
            <strong>{formatPrice(product.price)}</strong>
            <del>{formatPrice(product.originalPrice)}</del>
            <span>{product.discount}% off</span>
          </div>
          {saved ? (
            <button type="button" className="cart-text-button" onClick={() => updateCartItem(productId, { saveForLater: false })}>
              Move to cart
            </button>
          ) : (
            <div className="cart-item__actions">
              <div className="quantity-control">
                <button type="button" aria-label="Decrease quantity" onClick={() => updateCartItem(productId, { quantity: Math.max(1, item.quantity - 1) })} disabled={item.quantity <= 1}>
                  <Minus size={14} />
                </button>
                <span>{item.quantity}</span>
                <button type="button" aria-label="Increase quantity" onClick={() => updateCartItem(productId, { quantity: item.quantity + 1 })}>
                  <Plus size={14} />
                </button>
              </div>
              <button type="button" className="cart-text-button" onClick={() => updateCartItem(productId, { saveForLater: true })}>Save for later</button>
              <button type="button" className="cart-remove-button" onClick={() => removeCartItem(productId)}><Trash2 size={15} />Remove</button>
            </div>
          )}
        </div>
      </article>
    );
  };

  if (cart.length === 0) {
    return (
      <div className="cart-empty">
        <div><ShoppingBag size={44} /></div>
        <h1>Your bag is empty</h1>
        <p>Add products you love and they will appear here.</p>
        <Link to="/products">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        <div className="cart-heading"><div><small>Your shopping bag</small><h1>Cart</h1></div><span>{activeItems.length} {activeItems.length === 1 ? 'item' : 'items'}</span></div>
        <div className="cart-layout">
          <main>
            <section className="cart-card">
              {activeItems.length ? activeItems.map((item) => renderItem(item)) : <div className="saved-empty">No active cart items</div>}
            </section>
            {savedItems.length > 0 && (
              <section className="saved-section">
                <h2>Saved for later</h2>
                {savedItems.map((item) => renderItem(item, true))}
              </section>
            )}
          </main>
          {activeItems.length > 0 && (
            <aside className="cart-summary">
              <h2>Price details</h2>
              <div><span>Subtotal</span><strong>{formatPrice(cartTotals.subtotal)}</strong></div>
              <div><span>Delivery charges</span><strong className={cartTotals.delivery === 0 ? 'free-delivery' : ''}>{cartTotals.delivery === 0 ? 'FREE' : formatPrice(cartTotals.delivery)}</strong></div>
              <div className="cart-summary__total"><span>Total amount</span><strong>{formatPrice(cartTotals.total)}</strong></div>
              <p>You save {formatPrice(activeItems.reduce((sum, item) => sum + ((item.product.originalPrice - item.product.price) * item.quantity), 0))}</p>
              <Link to="/checkout" className="checkout-button">Proceed to checkout</Link>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}

export default CartPage;
