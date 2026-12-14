import { useEffect, useState } from 'react';
import { MapPin, Search, Tag } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../services/api';

const formatPrice = (price) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

function ClassifiedsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');

  useEffect(() => {
    api.get('/classifieds/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    api.get('/classifieds', { params: Object.fromEntries(searchParams.entries()) })
      .then(({ data }) => {
        setListings(data.listings || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  const update = (name, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value); else next.delete(name);
    next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <div className="classifieds-page">
      <div className="container">
        <div className="classifieds-heading">
          <div><small>VYNZO Classifieds</small><h1>Buy and sell locally</h1></div>
          <button type="button" onClick={() => navigate('/dashboard/customer')}>Sell on VYNZO</button>
        </div>
        <div className="classifieds-search">
          <Search size={18} />
          <input value={searchParams.get('q') || ''} onChange={(event) => update('q', event.target.value)} placeholder="Search used phones, furniture, vehicles and more" />
          <select value={searchParams.get('category') || ''} onChange={(event) => update('category', event.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </div>
        <div className="classifieds-toolbar">
          <p>{pagination.total} local listings</p>
          <div>
            <select value={searchParams.get('sort') || 'newest'} onChange={(event) => update('sort', event.target.value)}>
              <option value="newest">Newest first</option>
              <option value="popular">Most viewed</option>
              <option value="priceAsc">Price low to high</option>
              <option value="priceDesc">Price high to low</option>
            </select>
            <button type="button" className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')}>Grid</button>
            <button type="button" className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}>List</button>
          </div>
        </div>
        {loading ? <div className="catalogue-state"><span className="loading-spinner" /><p>Loading classifieds...</p></div> :
          listings.length === 0 ? <div className="catalogue-state no-results"><Tag size={38} /><h2>No listings found</h2><p>Try another category or search term.</p></div> :
          <div className={view === 'grid' ? 'classified-grid' : 'classified-list'}>
            {listings.map((listing) => (
              <article key={listing._id}>
                <img src={listing.images?.[0] || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=700&q=88'} alt={listing.title} />
                <div>
                  <small>{listing.condition} · {listing.sellerType}</small>
                  <h2>{listing.title}</h2>
                  <strong>{formatPrice(listing.price)} {listing.negotiable && <em>Negotiable</em>}</strong>
                  <p><MapPin size={14} />{listing.approximateLocation || `${listing.city}, ${listing.state}`}</p>
                  <p>{listing.description.slice(0, 100)}</p>
                  <button type="button" onClick={async () => {
                    if (!localStorage.getItem('vynzo-token')) {
                      navigate('/login');
                      return;
                    }
                    const message = window.prompt('Message the seller');
                    if (!message) return;
                    try {
                      await api.post(`/classifieds/${listing._id}/inquiry`, { message });
                      window.alert('Inquiry sent securely');
                    } catch (error) {
                      window.alert(error.message);
                    }
                  }}>Contact seller</button>
                </div>
              </article>
            ))}
          </div>}
        {pagination.pages > 1 && <nav className="pagination">
          {Array.from({ length: pagination.pages }, (_, index) => index + 1).map((page) => <button type="button" key={page} className={page === pagination.page ? 'is-active' : ''} onClick={() => update('page', String(page))}>{page}</button>)}
        </nav>}
      </div>
    </div>
  );
}

export default ClassifiedsPage;
