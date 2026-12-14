import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import FilterSortModal from '../components/FilterSortModal';

const initialFilters = {
  category: '',
  subcategory: '',
  brand: '',
  minPrice: '',
  maxPrice: '',
  rating: '',
  discount: '',
  inStock: '',
  new: '',
  bestSeller: '',
  trending: '',
  fastDelivery: '',
  freeDelivery: '',
};

function CataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const sort = searchParams.get('sort') || 'popularity';

  useEffect(() => {
    setFilters({
      category: searchParams.get('category') || '',
      subcategory: searchParams.get('subcategory') || '',
      brand: searchParams.get('brand') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      rating: searchParams.get('rating') || '',
      discount: searchParams.get('discount') || '',
      inStock: searchParams.get('inStock') || '',
      new: searchParams.get('new') || '',
      bestSeller: searchParams.get('bestSeller') || '',
      trending: searchParams.get('trending') || '',
      fastDelivery: searchParams.get('fastDelivery') || '',
      freeDelivery: searchParams.get('freeDelivery') || '',
    });
  }, [searchParams]);

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/products/brands')])
      .then(([categoryResponse, brandResponse]) => {
        setCategories(categoryResponse.data.categories || []);
        setBrands((brandResponse.data.brands || []).map((brand) => typeof brand === 'string' ? { name: brand, count: null } : brand));
      })
      .catch(() => {
        setCategories([]);
        setBrands([]);
      });
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      const params = Object.fromEntries(searchParams.entries());
      try {
        const { data } = await api.get('/products', { params });
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
      } catch (requestError) {
        setError(requestError.message || 'Unable to load products');
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [searchParams]);

  const updateFilter = (name, value) => {
    const next = { ...filters, [name]: value };
    if (name === 'category') next.subcategory = '';
    setFilters(next);
  };

  const clearFilters = () => {
    setFilters(initialFilters);
    const next = new URLSearchParams();
    const q = searchParams.get('q');
    if (q) next.set('q', q);
    setSearchParams(next);
  };

  const changePage = (page) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(page));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const query = searchParams.get('q');

  return (
    <div className="catalogue-page">
      <div className="container">
        <div className="catalogue-toolbar">
          <div>
            <small>{query ? `Search results for "${query}"` : 'Explore the collection'}</small>
            <h1>{query ? 'Product search' : 'All products'}</h1>
          </div>
          <button type="button" className="mobile-filter-button" onClick={() => setFilterModalOpen(true)}><SlidersHorizontal size={17} />Filter &amp; Sort</button>
          <button type="button" className="desktop-filter-button" onClick={() => setFilterModalOpen(true)}><SlidersHorizontal size={17} />Filter &amp; Sort</button>
          <label className="sort-control"><span>Sort by</span><select value={sort} onChange={(event) => {
            const next = new URLSearchParams(searchParams);
            next.set('sort', event.target.value);
            next.set('page', '1');
            setSearchParams(next);
          }}>
            <option value="relevance">Relevance</option>
            <option value="popularity">Popularity</option>
            <option value="priceAsc">Price: low to high</option>
            <option value="priceDesc">Price: high to low</option>
            <option value="new">Newest first</option>
            <option value="rating">Customer ratings</option>
            <option value="discount">Highest discount</option>
          </select></label>
        </div>
        <div className="active-filter-chips" aria-label="Active filters">
          {[
            ...filters.category.split(',').filter(Boolean).map((value) => ['category', value, `Category: ${value}`]),
            ...filters.brand.split(',').filter(Boolean).map((value) => ['brand', value, `Brand: ${value}`]),
            ...(filters.minPrice ? [['minPrice', filters.minPrice, `Min ₹${filters.minPrice}`]] : []),
            ...(filters.maxPrice ? [['maxPrice', filters.maxPrice, `Max ₹${filters.maxPrice}`]] : []),
            ...(filters.rating ? [['rating', filters.rating, `${filters.rating}★ & above`]] : []),
            ...(filters.discount ? [['discount', filters.discount, `${filters.discount}% off`]] : []),
            ...(filters.inStock ? [['inStock', filters.inStock, filters.inStock === 'true' ? 'In stock' : 'Out of stock']] : []),
          ].map(([name, value, label]) => (
            <button type="button" key={`${name}-${value}`} onClick={() => {
              if (name === 'category' || name === 'brand') {
                const values = filters[name].split(',').filter((item) => item && item !== value);
                updateFilter(name, values.join(','));
                const next = new URLSearchParams(searchParams);
                if (values.length) next.set(name, values.join(',')); else next.delete(name);
                next.set('page', '1');
                setSearchParams(next);
              } else {
                updateFilter(name, '');
                const next = new URLSearchParams(searchParams);
                next.delete(name);
                next.set('page', '1');
                setSearchParams(next);
              }
            }}>{label}<X size={13} /></button>
          ))}
          {searchParams.get('q') && <button type="button" onClick={() => {
            const next = new URLSearchParams(searchParams);
            next.delete('q');
            setSearchParams(next);
          }}>Search: {searchParams.get('q')}<X size={13} /></button>}
        </div>
        <div className="catalogue-layout">
          <aside className="catalogue-sidebar" aria-label="Filter summary">
            <div className="catalogue-sidebar-summary"><strong>{pagination.total} products</strong><button type="button" onClick={() => setFilterModalOpen(true)}>Open FILTER &amp; SORT</button></div>
          </aside>
          <main className="catalogue-results">
            {loading ? <div className="catalogue-state"><span className="loading-spinner" /><p>Loading products...</p></div> :
              error ? <div className="catalogue-state"><Search size={36} /><h2>Something went wrong</h2><p>{error}</p></div> :
              products.length === 0 ? <div className="catalogue-state no-results"><Search size={42} /><h2>No products found</h2><p>Try changing your search or removing some filters.</p><button type="button" onClick={clearFilters}>Clear filters</button></div> :
              <>
                <div className="catalogue-product-grid">{products.map((product) => <ProductCard key={product._id} product={product} />)}</div>
                {pagination.pages > 1 && <nav className="pagination" aria-label="Pagination">
                  <button type="button" disabled={pagination.page <= 1} onClick={() => changePage(pagination.page - 1)}>Previous</button>
                  {Array.from({ length: pagination.pages }, (_, index) => index + 1).filter((page) => page === 1 || page === pagination.pages || Math.abs(page - pagination.page) <= 1).map((page) => (
                    <button type="button" key={page} className={page === pagination.page ? 'is-active' : ''} onClick={() => changePage(page)}>{page}</button>
                  ))}
                  <button type="button" disabled={pagination.page >= pagination.pages} onClick={() => changePage(pagination.page + 1)}>Next</button>
                </nav>}
              </>}
          </main>
        </div>
      </div>
      <FilterSortModal
        open={filterModalOpen}
        initial={{ ...filters, sort }}
        categories={categories}
        brands={brands}
        onCancel={() => setFilterModalOpen(false)}
        onReset={() => {
          setFilters(initialFilters);
          const next = new URLSearchParams();
          const q = searchParams.get('q');
          if (q) next.set('q', q);
          setSearchParams(next);
          setFilterModalOpen(false);
        }}
        onApply={(draft) => {
          const next = new URLSearchParams(searchParams);
          Object.entries(draft).forEach(([name, value]) => {
            if (name === 'sort') {
              if (value) next.set('sort', value);
            } else if (value) next.set(name, value);
            else next.delete(name);
          });
          next.set('page', '1');
          setSearchParams(next);
          setFilterModalOpen(false);
        }}
      />
    </div>
  );
}

export default CataloguePage;
