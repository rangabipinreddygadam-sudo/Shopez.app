import { useEffect, useState } from 'react';
import { ArrowLeft, Heart, Minus, Plus, ShieldCheck, Share2, Star, Truck, ZoomIn } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useStore } from '../context/useStore';
import { toast } from 'react-toastify';
import { useAuth } from '../context/useAuth';

function formatPrice(price) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);
}

function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState('');
  const [related, setRelated] = useState([]);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [deliveryPincode, setDeliveryPincode] = useState(localStorage.getItem('vynzo-delivery-pincode') || '');
  const [deliveryCheck, setDeliveryCheck] = useState(null);
  const { user } = useAuth();
  const { wishlist, addToCart, toggleWishlist } = useStore();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data.product);
        setActiveImage(data.product.image);
        setRelated(data.related || []);
        setSelectedColor(data.product.colors?.[0] || '');
        setSelectedSize(data.product.sizes?.[0] || '');
        const recent = JSON.parse(localStorage.getItem('vynzo-recently-viewed') || '[]');
        const next = [data.product, ...recent.filter((item) => (item._id || item.id) !== data.product._id)].slice(0, 6);
        localStorage.setItem('vynzo-recently-viewed', JSON.stringify(next));
        setRecentlyViewed(next.slice(1));
      } catch (requestError) {
        setError(requestError.message || 'Product could not be loaded');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    api.get(`/reviews/product/${id}`).then(({ data }) => setReviews(data.reviews || [])).catch(() => setReviews([]));
  }, [id]);

  const submitReview = async (event) => {
    event.preventDefault();
    if (!user) {
      toast.error('Sign in to submit a review');
      navigate('/login');
      return;
    }
    try {
      await api.post('/reviews', { productId: id, ...reviewForm });
      toast.success('Review submitted');
      const { data } = await api.get(`/reviews/product/${id}`);
      setReviews(data.reviews || []);
      setReviewForm({ rating: 5, title: '', comment: '' });
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (loading) return <div className="product-detail-state"><span className="loading-spinner" /><p>Loading product...</p></div>;
  if (error || !product) return <div className="product-detail-state"><h1>Product unavailable</h1><p>{error}</p><Link to="/products">Browse products</Link></div>;

  const saved = wishlist.some((item) => (item._id || item.id) === product._id);
  const images = [product.image, ...(product.images || [])].filter(Boolean);

  return (
    <div className="product-details-page">
      <div className="container">
        <Link className="back-link" to="/products"><ArrowLeft size={16} />Back to catalogue</Link>
        <div className="product-details-grid">
          <div className="product-gallery">
            <div className="product-thumbnails">{images.map((image) => <button type="button" key={image} className={activeImage === image ? 'is-active' : ''} onClick={() => setActiveImage(image)}><img src={image} alt="" /></button>)}</div>
            <button type="button" className={zoom ? 'product-main-image is-zoomed' : 'product-main-image'} onClick={() => setZoom((value) => !value)} aria-label="Toggle image zoom"><img src={activeImage || product.image} alt={product.title} /><ZoomIn size={18} /></button>
          </div>
          <div className="product-detail-info">
            <small className="detail-brand">{product.brand}</small>
            <h1>{product.title}</h1>
            <div className="detail-rating"><span>{product.rating} <Star size={13} fill="currentColor" /></span><b>{product.reviews.toLocaleString('en-IN')} ratings</b></div>
            <div className="detail-price"><strong>{formatPrice(product.price)}</strong><del>{formatPrice(product.originalPrice)}</del><span>{product.discount}% off</span></div>
            <p className="detail-delivery"><Truck size={18} />{product.delivery}</p>
            <div className="detail-pincode">
              <strong>Check delivery</strong>
              <div><input aria-label="Delivery PIN code" value={deliveryPincode} onChange={(event) => setDeliveryPincode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))} placeholder="6-digit PIN code" /><button type="button" onClick={async () => {
                if (!/^[1-9][0-9]{5}$/.test(deliveryPincode)) {
                  setDeliveryCheck({ success: false, message: 'Enter a valid 6-digit Indian PIN code' });
                  return;
                }
                try {
                  const { data } = await api.post('/location/check-serviceability', { pincode: deliveryPincode, subtotal: product.price });
                  setDeliveryCheck(data);
                  if (data.location) {
                    const office = data.location.postOffices?.[0];
                    const label = [data.location.district || office?.name, data.location.state, deliveryPincode].filter(Boolean).join(', ');
                    localStorage.setItem('vynzo-delivery-pincode', deliveryPincode);
                    localStorage.setItem('vynzo-delivery-location', label);
                    localStorage.removeItem('vynzo-delivery-coordinates');
                    window.dispatchEvent(new Event('vynzo-location-changed'));
                  }
                } catch (error) {
                  setDeliveryCheck({ success: false, message: error.message });
                }
              }}>Check</button></div>
              {deliveryCheck && <small className={deliveryCheck.serviceable ? 'delivery-ok' : 'delivery-no'}>{deliveryCheck.serviceable ? `${deliveryCheck.postalVerified === false ? 'Postal details unavailable · ' : ''}Available · Standard ${deliveryCheck.standardDays} days · COD ${deliveryCheck.codAvailable ? 'available' : 'not available'}` : deliveryCheck.message || deliveryCheck.reason}</small>}
            </div>
            <p className="detail-description">{product.description || 'A carefully selected VYNZO product designed for dependable everyday use.'}</p>
            {product.colors?.length > 0 && <div className="detail-options"><strong>Colour</strong><div>{product.colors.map((color) => <button type="button" key={color} className={selectedColor === color ? 'active' : ''} onClick={() => setSelectedColor(color)}>{color}</button>)}</div></div>}
            {product.sizes?.length > 0 && <div className="detail-options"><strong>Size</strong><div>{product.sizes.map((size) => <button type="button" key={size} className={selectedSize === size ? 'active' : ''} onClick={() => setSelectedSize(size)}>{size}</button>)}</div></div>}
            <div className="detail-options"><strong>Quantity</strong><div className="detail-quantity"><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={14} /></button><span>{quantity}</span><button type="button" onClick={() => setQuantity((value) => Math.min(99, value + 1))}><Plus size={14} /></button></div></div>
            <div className="detail-actions">
              <button type="button" className="detail-cart" disabled={!product.inStock} onClick={() => addToCart(product, quantity)}>{product.inStock ? 'Add to cart' : 'Out of stock'}</button>
              <button type="button" className="detail-buy" disabled={!product.inStock} onClick={async () => { const added = await addToCart(product, quantity); if (added) navigate('/checkout'); }}>Buy now</button>
              <button type="button" className={saved ? 'detail-wishlist is-active' : 'detail-wishlist'} onClick={() => toggleWishlist(product)}><Heart size={19} fill={saved ? 'currentColor' : 'none'} />Wishlist</button>
              <button type="button" className="detail-share" onClick={async () => {
                try {
                  if (navigator.share) await navigator.share({ title: product.title, url: window.location.href });
                  else {
                    await navigator.clipboard.writeText(window.location.href);
                    toast.success('Product link copied');
                  }
                } catch {}
              }}><Share2 size={18} />Share</button>
            </div>
            <div className="detail-assurance"><ShieldCheck size={21} /><div><strong>VYNZO assured</strong><small>Secure purchase and easy returns</small></div></div>
            <div className="detail-seller"><strong>Sold by</strong><span>{product.sellerName || 'VYNZO Marketplace'}</span></div>
          </div>
        </div>
        {product.specifications && Object.keys(product.specifications).length > 0 && <section className="detail-specifications"><h2>Specifications</h2><div>{Object.entries(product.specifications).map(([key, value]) => <div key={key}><span>{key}</span><strong>{value}</strong></div>)}</div></section>}
        <section className="detail-specifications"><h2>Ratings and reviews</h2><div className="review-layout"><div className="review-list">{reviews.length ? reviews.map((review) => <article key={review._id}><strong>{review.customer?.name || 'VYNZO customer'}</strong><span>{review.rating}★</span>{review.title && <h3>{review.title}</h3>}<p>{review.comment}</p></article>) : <p>No reviews yet. Be the first to review.</p>}</div>{user && <form className="review-form" onSubmit={submitReview}><label>Rating<select value={reviewForm.rating} onChange={(event) => setReviewForm({ ...reviewForm, rating: Number(event.target.value) })}><option value="5">5 - Excellent</option><option value="4">4 - Good</option><option value="3">3 - Average</option><option value="2">2 - Poor</option><option value="1">1 - Very poor</option></select></label><label>Title<input value={reviewForm.title} onChange={(event) => setReviewForm({ ...reviewForm, title: event.target.value })} /></label><label>Review<textarea value={reviewForm.comment} onChange={(event) => setReviewForm({ ...reviewForm, comment: event.target.value })} /></label><button type="submit">Submit review</button></form>}</div></section>
        {related.length > 0 && <section className="detail-related"><h2>Related products</h2><div>{related.map((item) => <Link key={item._id} to={`/product/${item._id}`}><img src={item.image} alt={item.title} /><strong>{item.title}</strong><span>{formatPrice(item.price)}</span></Link>)}</div></section>}
        {recentlyViewed.length > 0 && <section className="detail-related"><h2>Recently viewed</h2><div>{recentlyViewed.map((item) => <Link key={item._id} to={`/product/${item._id}`}><img src={item.image} alt={item.title} /><strong>{item.title}</strong><span>{formatPrice(item.price)}</span></Link>)}</div></section>}
      </div>
    </div>
  );
}

export default ProductDetailsPage;
