import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, MapPin, Package, Search, ShoppingBag, Store, UserRound } from 'lucide-react';
import Brand from './Brand';
import { useStore } from '../context/StoreContext';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function Header() {
  const [query, setQuery] = useState('');
  const [locationOpen, setLocationOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [deliveryPincode, setDeliveryPincode] = useState(localStorage.getItem('vynzo-delivery-pincode') || '');
  const [deliveryLocation, setDeliveryLocation] = useState(localStorage.getItem('vynzo-delivery-location') || 'Hyderabad 500001');
  const [locationLoading, setLocationLoading] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vynzo-search-history') || '[]'); } catch { return []; }
  });
  const timer = useRef(null);
  const locationMapRef = useRef(null);
  const navigate = useNavigate();
  const { cart, wishlist } = useStore();
  const { user } = useAuth();
  useEffect(() => {
    const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!key || document.querySelector('script[data-vynzo-maps]')) return;
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.dataset.vynzoMaps = 'true';
    document.head.appendChild(script);
  }, []);
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!query.trim()) {
      setSuggestions([]);
      return undefined;
    }
    timer.current = window.setTimeout(async () => {
      try {
        const { data } = await api.get('/products/suggestions', { params: { q: query } });
        setSuggestions(data.suggestions || []);
      } catch {
        setSuggestions([]);
      }
    }, 250);
    return () => window.clearTimeout(timer.current);
  }, [query]);

  const submitSearch = (term = query) => {
    const value = term.trim();
    if (!value) return;
    const nextHistory = [value, ...history.filter((item) => item !== value)].slice(0, 6);
    setHistory(nextHistory);
    localStorage.setItem('vynzo-search-history', JSON.stringify(nextHistory));
    setQuery('');
    navigate(`/products?q=${encodeURIComponent(value)}`);
  };

  return (
    <header className="store-header">
      <div className="container store-header__main">
        <Brand />
        <div className="location-selector">
          <button type="button" onClick={() => setLocationOpen((open) => !open)} aria-expanded={locationOpen}>
            <MapPin size={18} />
            <span><small>Delivering to</small><strong>{deliveryLocation}</strong></span>
          </button>
          {locationOpen && (
            <div className="location-menu">
              <strong>Choose delivery location</strong>
              <input aria-label="Delivery pincode" placeholder="Enter 6-digit PIN code" value={deliveryPincode} onChange={(event) => setDeliveryPincode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))} />
              <button type="button" disabled={locationLoading} onClick={async () => {
                if (!/^[1-9][0-9]{5}$/.test(deliveryPincode)) {
                  window.alert('Enter a valid 6-digit Indian PIN code');
                  return;
                }
                setLocationLoading(true);
                try {
                  const { data } = await api.get(`/location/pincode/${deliveryPincode}`);
                  const office = data.postOffices?.[0];
                  const label = `${office?.district || office?.name || 'India'} ${deliveryPincode}`;
                  setDeliveryLocation(label);
                  localStorage.setItem('vynzo-delivery-pincode', deliveryPincode);
                  localStorage.setItem('vynzo-delivery-location', label);
                  if (window.google?.maps && locationMapRef.current) {
                    new window.google.maps.Geocoder().geocode({ address: `${deliveryPincode}, India` }, (results, status) => {
                      if (status !== 'OK' || !results?.[0]) return;
                      const position = results[0].geometry.location;
                      const map = new window.google.maps.Map(locationMapRef.current, { center: position, zoom: 14 });
                      new window.google.maps.Marker({ map, position, draggable: true });
                    });
                  }
                  setLocationOpen(false);
                } catch (error) {
                  window.alert(error.message || 'PIN code lookup failed');
                } finally {
                  setLocationLoading(false);
                }
              }}>{locationLoading ? 'Checking...' : 'Apply'}</button>
              {import.meta.env.VITE_GOOGLE_MAPS_API_KEY && <div ref={locationMapRef} style={{ height: '180px', width: '232px', borderRadius: '8px', overflow: 'hidden' }} />}
              <button type="button" onClick={() => {
                if (!navigator.geolocation) return window.alert('Location permission is unavailable');
                navigator.geolocation.getCurrentPosition(async (position) => {
                  const { latitude, longitude } = position.coords;
                  try {
                    if (window.google?.maps?.Geocoder) {
                      const result = await new window.google.maps.Geocoder().geocode({ location: { lat: latitude, lng: longitude } });
                      const address = result.results?.[0]?.formatted_address;
                      if (address) {
                        setDeliveryLocation(address);
                        localStorage.setItem('vynzo-delivery-location', address);
                      }
                    } else {
                      window.alert(`Current location: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}. Add Google Maps API key for address geocoding.`);
                    }
                  } catch {
                    window.alert('Could not geocode the current location');
                  }
                }, () => window.alert('Location permission was denied'), { enableHighAccuracy: true, timeout: 10000 });
              }}>Use current location</button>
            </div>
          )}
        </div>
        <div className="store-search">
          <Search size={19} />
          <form onSubmit={(event) => { event.preventDefault(); submitSearch(); }}>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onBlur={() => window.setTimeout(() => setQuery(''), 150)}
              placeholder="Search for products, brands and categories"
              aria-label="Search products"
            />
          </form>
          {(query || history.length > 0) && (
            <div className="search-suggestions">
              {!query && history.length > 0 && <div className="search-history"><small>Recent searches</small>{history.map((item) => (
                <button type="button" key={item} onMouseDown={() => submitSearch(item)}><Search size={14} /><span>{item}</span></button>
              ))}</div>}
              {query && suggestions.length ? suggestions.map((product) => (
                <button type="button" key={product._id} onMouseDown={() => submitSearch(product.title)}>
                  <img src={product.image} alt="" />
                  <span><strong>{product.title}</strong><small>{product.brand} · {product.category}</small></span>
                </button>
              )) : query ? <div className="search-empty">Press Enter to search</div> : null}
            </div>
          )}
        </div>
        <div className="store-actions">
          <Link to="/classifieds" className="store-action"><Store size={20} /><span>Classifieds</span></Link>
          <div className="account-action">
            <button type="button" className="store-action" onClick={() => setAccountOpen((open) => !open)}><UserRound size={20} /><span>{user ? user.name.split(' ')[0] : 'Login'} <ChevronDown size={12} /></span></button>
            {accountOpen && <div className="account-dropdown">
              {user ? <>
                <Link to={`/dashboard/${user.role}`} onClick={() => setAccountOpen(false)}>My Account</Link>
                <Link to="/dashboard/customer" onClick={() => setAccountOpen(false)}>Profile &amp; Addresses</Link>
              </> : <><Link to="/login" onClick={() => setAccountOpen(false)}>Login</Link><Link to="/register" onClick={() => setAccountOpen(false)}>Sign Up</Link></>}
              <Link to="/wishlist" onClick={() => setAccountOpen(false)}>Wishlist</Link>
              <Link to="/classifieds" onClick={() => setAccountOpen(false)}>Classified listings</Link>
            </div>}
          </div>
          {user && <Link to="/dashboard/customer" className="store-action"><Package size={20} /><span>Orders</span></Link>}
          <Link to="/wishlist" className="store-action store-action--count">
            <Heart size={20} /><span>Wishlist</span>{wishlist.length > 0 && <b>{wishlist.length}</b>}
          </Link>
          <Link to="/cart" className="store-action store-action--count">
            <ShoppingBag size={20} /><span>Cart</span>{cart.length > 0 && <b>{cart.length}</b>}
          </Link>
        </div>
      </div>
      <div className="seller-strip">
        <div className="container">
          <Store size={15} />
          <a href="/sell">Sell on VYNZO</a>
        </div>
      </div>
    </header>
  );
}

export default Header;
