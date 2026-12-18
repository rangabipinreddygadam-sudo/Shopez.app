import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, MapPin, Moon, Package, Search, ShoppingBag, Store, Sun, UserRound } from 'lucide-react';
import Brand from './Brand';
import { useStore } from '../context/useStore';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/useTheme';

function subscribeToDeliveryLocation(onChange) {
  window.addEventListener('storage', onChange);
  window.addEventListener('vynzo-location-changed', onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener('vynzo-location-changed', onChange);
  };
}

function getDeliveryLocationSnapshot() {
  return localStorage.getItem('vynzo-delivery-location') || 'Choose a location';
}

function Header() {
  const [query, setQuery] = useState('');
  const [locationOpen, setLocationOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [deliveryPincode, setDeliveryPincode] = useState(localStorage.getItem('vynzo-delivery-pincode') || '');
  const deliveryLocation = useSyncExternalStore(
    subscribeToDeliveryLocation,
    getDeliveryLocationSnapshot,
    () => 'Choose a location',
  );
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vynzo-search-history') || '[]'); } catch { return []; }
  });
  const timer = useRef(null);
  const navigate = useNavigate();
  const { cart, wishlist } = useStore();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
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
    if (!query.trim()) return undefined;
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

  const saveDeliveryLocation = (pincode, label, coordinates) => {
    setDeliveryPincode(pincode);
    if (pincode) localStorage.setItem('vynzo-delivery-pincode', pincode);
    else localStorage.removeItem('vynzo-delivery-pincode');
    localStorage.setItem('vynzo-delivery-location', label);
    if (coordinates) localStorage.setItem('vynzo-delivery-coordinates', JSON.stringify(coordinates));
    else localStorage.removeItem('vynzo-delivery-coordinates');
    window.dispatchEvent(new Event('vynzo-location-changed'));
  };

  const applyPincode = async () => {
    if (!/^[1-9][0-9]{5}$/.test(deliveryPincode)) {
      setLocationError('Enter a valid 6-digit Indian PIN code.');
      return;
    }
    setLocationLoading(true);
    setLocationError('');
    try {
      const { data } = await api.get(`/location/pincode/${deliveryPincode}`);
      const office = data.postOffices?.[0];
      const label = office
        ? [office.district || office.name, office.state, deliveryPincode].filter(Boolean).join(', ')
        : `PIN ${deliveryPincode} · India`;
      saveDeliveryLocation(deliveryPincode, label || `India ${deliveryPincode}`);
      if (data.postalVerified) setLocationOpen(false);
      else setLocationError('Postal details are temporarily unavailable; this PIN uses nationwide delivery settings.');
    } catch (error) {
      setLocationError(error.message || 'PIN code lookup failed.');
    } finally {
      setLocationLoading(false);
    }
  };

  const useCurrentLocation = async () => {
    if (!navigator.geolocation) {
      setLocationError('Location access is unavailable in this browser.');
      return;
    }
    setLocationLoading(true);
    setLocationError('');
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        });
      });
      const coordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      let label = `Near ${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`;
      let pincode = '';
      let locationMessage = '';

      if (window.google?.maps?.Geocoder) {
        try {
          const result = await new window.google.maps.Geocoder().geocode({
            location: { lat: coordinates.latitude, lng: coordinates.longitude },
          });
          const address = result.results?.[0];
          const components = address?.address_components || [];
          const postalCode = components.find((component) => component.types.includes('postal_code'))?.long_name;
          if (address?.formatted_address) label = address.formatted_address;
          if (/^[1-9][0-9]{5}$/.test(postalCode || '')) {
            const { data } = await api.get(`/location/pincode/${postalCode}`);
            const office = data.postOffices?.[0];
            pincode = postalCode;
            label = office
              ? [office.district || office.name, office.state, pincode].filter(Boolean).join(', ')
              : `PIN ${pincode} · India`;
            if (!data.postalVerified) locationMessage = 'Postal details are temporarily unavailable; this PIN uses nationwide delivery settings.';
          } else locationMessage = 'GPS location saved. Enter your 6-digit PIN code to check delivery.';
        } catch (error) {
          locationMessage = `GPS location saved; address lookup failed. Enter your PIN code to check delivery. ${error.message || ''}`.trim();
        }
      } else {
        locationMessage = 'GPS coordinates saved. Enter your 6-digit PIN code to check delivery.';
      }

      saveDeliveryLocation(pincode, label, coordinates);
      setLocationError(locationMessage);
      if (pincode && !locationMessage) setLocationOpen(false);
    } catch (error) {
      const messages = {
        1: 'Location permission was denied. Allow location access or enter your PIN code.',
        2: 'Your location could not be determined. Try again or enter your PIN code.',
        3: 'Location request timed out. Try again or enter your PIN code.',
      };
      setLocationError(messages[error.code] || error.message || 'Could not get your current location.');
    } finally {
      setLocationLoading(false);
    }
  };

  return (
    <header className="store-header">
      <div className="container store-header__main">
        <Brand />
        <div className="location-selector">
          <button type="button" onClick={() => {
            setDeliveryPincode(localStorage.getItem('vynzo-delivery-pincode') || '');
            setLocationError('');
            setLocationOpen((open) => !open);
          }} aria-expanded={locationOpen}>
            <MapPin size={18} />
            <span><small>Delivering to</small><strong>{deliveryLocation}</strong></span>
          </button>
          {locationOpen && (
            <div className="location-menu">
              <strong>Choose delivery location</strong>
              <input aria-label="Delivery pincode" placeholder="Enter 6-digit PIN code" value={deliveryPincode} onChange={(event) => setDeliveryPincode(event.target.value.replace(/[^0-9]/g, '').slice(0, 6))} />
              <button type="button" disabled={locationLoading} onClick={applyPincode}>{locationLoading ? 'Checking...' : 'Apply'}</button>
              <button type="button" disabled={locationLoading} onClick={useCurrentLocation}>{locationLoading ? 'Finding location...' : 'Use current location'}</button>
              {locationError && <small className="location-error" role="alert">{locationError}</small>}
            </div>
          )}
        </div>
        <div className="store-search">
          <Search size={19} />
          <form onSubmit={(event) => { event.preventDefault(); submitSearch(); }}>
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (!event.target.value.trim()) setSuggestions([]);
              }}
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
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} aria-pressed={theme === 'dark'}>
            <span className="theme-toggle__track"><span className="theme-toggle__thumb">{theme === 'light' ? <Sun size={13} /> : <Moon size={13} />}</span></span>
            <span className="theme-toggle__label">{theme === 'light' ? 'Light' : 'Dark'}</span>
          </button>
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
