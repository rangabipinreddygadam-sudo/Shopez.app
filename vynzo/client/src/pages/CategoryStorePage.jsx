import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import FilterSortModal from '../components/FilterSortModal';

function CategoryStorePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [category, setCategory] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [banners, setBanners] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [collections, setCollections] = useState({});
  const [loading, setLoading] = useState(true);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [filterOpen, setFilterOpen] = useState(false);

  const filters = useMemo(() => ({
    category: category?.name || '',
    subcategory: searchParams.get('subcategory') || '',
    brand: searchParams.get('brand') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    rating: searchParams.get('rating') || '',
    discount: searchParams.get('discount') || '',
    inStock: searchParams.get('inStock') || '',
    fastDelivery: searchParams.get('fastDelivery') || '',
    freeDelivery: searchParams.get('freeDelivery') || '',
    sort: searchParams.get('sort') || 'popularity',
  }), [category, searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.get(`/categories/${slug}`),
      api.get('/categories'),
      api.get('/products/brands'),
      api.get('/banners'),
      api.get(`/products/category/${slug}`, { params: Object.fromEntries(searchParams.entries()) }),
    ]).then(([categoryResponse, categoriesResponse, brandsResponse, bannerResponse, productsResponse]) => {
      if (!active) return;
      const nextCategory = categoryResponse.data.category;
      setCategory(nextCategory);
      setCategories(categoriesResponse.data.categories || []);
      setBrands((brandsResponse.data.brands || []).map((brand) => typeof brand === 'string' ? { name: brand } : brand));
      setBanners((bannerResponse.data.banners || []).filter((banner) => !banner.categorySlug || banner.categorySlug === slug));
      setProducts(productsResponse.data.products || []);
      setPagination(productsResponse.data.pagination || { page: 1, pages: 1, total: 0 });
    }).catch(() => {
      setCategory(null);
      setProducts([]);
    }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [slug, searchParams]);

  useEffect(() => {
    if (!category) return;
    Promise.all([
      api.get('/products/collections/bestsellers', { params: { category: slug, limit: 8 } }),
      api.get('/products/collections/trending', { params: { category: slug, limit: 8 } }),
      api.get('/products/collections/new-arrivals', { params: { category: slug, limit: 8 } }),
      api.get('/products/collections/discount', { params: { category: slug, limit: 8 } }),
      api.get('/products/collections/budget', { params: { category: slug, limit: 8 } }),
    ]).then(([best, trending, newArrival, discount, budget]) => {
      setCollections({
        bestsellers: best.data.products || [],
        trending: trending.data.products || [],
        newArrivals: newArrival.data.products || [],
        discount: discount.data.products || [],
        budget: budget.data.products || [],
      });
    }).catch(() => setCollections({}));
  }, [category, slug]);

  useEffect(() => {
    if (banners.length < 2) return undefined;
    const timer = window.setInterval(() => setBannerIndex((index) => (index + 1) % banners.length), 5000);
    return () => window.clearInterval(timer);
  }, [banners]);

  const changePage = (page) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(page));
    setSearchParams(next);
  };

  const applyModal = (draft) => {
    const next = new URLSearchParams(searchParams);
    ['subcategory','brand','minPrice','maxPrice','rating','discount','inStock','fastDelivery','freeDelivery','sort'].forEach((name) => {
      if (draft[name]) next.set(name, draft[name]); else next.delete(name);
    });
    next.set('page', '1');
    setSearchParams(next);
    setFilterOpen(false);
  };

  const section = (title, items, collection) => (
    <section className="category-store-section">
      <div className="category-section-heading"><div><h2>{title}</h2><p>Selected from live VYNZO inventory</p></div>
        <button type="button" onClick={() => navigate(`/products?category=${encodeURIComponent(category.name)}&collection=${encodeURIComponent(collection)}`)}>View all</button>
      </div>
      {items?.length ? <div className="category-product-strip">{items.map((product) => <ProductCard key={product._id} product={product} />)}</div> :
        <div className="category-section-empty">More products will appear here as inventory is added.</div>}
    </section>
  );

  if (!category && !loading) return <div className="catalogue-state"><h1>Category unavailable</h1><Link to="/products">Browse all products</Link></div>;

  return (
    <div className="category-store-page">
      <div className="category-breadcrumb container">
        <Link to="/">Home</Link><span>/</span><span>{category?.name || 'Category'}</span>
      </div>
      <div className="container">
        <div className="category-store-heading">
          <div><small>VYNZO {category?.name}</small><h1>{category?.name} – Everything for Your Day</h1><p>{category?.description}</p></div>
        </div>
        <div className="category-subcategory-row">
          {(category?.subcategories || []).map((subcategory) => (
            <button type="button" key={subcategory} className={searchParams.get('subcategory') === subcategory ? 'active' : ''} onClick={() => {
              const next = new URLSearchParams(searchParams);
              if (next.get('subcategory') === subcategory) next.delete('subcategory'); else next.set('subcategory', subcategory);
              next.set('page', '1');
              setSearchParams(next);
            }}><span>{subcategory.slice(0, 1)}</span><strong>{subcategory}</strong></button>
          ))}
        </div>
        {banners.length > 0 && <div className="category-banner-carousel">
          {banners.map((banner, index) => <article key={banner._id} className={index === bannerIndex ? 'active' : ''}>
            <img src={banner.image} alt={banner.title} />
            <div><small>VYNZO SPECIALS</small><h2>{banner.title}</h2><p>{banner.subtitle}</p><button type="button" onClick={() => window.location.assign(banner.linkUrl || (banner.categorySlug ? `/category/${banner.categorySlug}` : '/products'))}>Shop now</button></div>
          </article>)}
          <button type="button" className="category-banner-arrow left" onClick={() => setBannerIndex((bannerIndex - 1 + banners.length) % banners.length)} aria-label="Previous banner"><ChevronLeft /></button>
          <button type="button" className="category-banner-arrow right" onClick={() => setBannerIndex((bannerIndex + 1) % banners.length)} aria-label="Next banner"><ChevronRight /></button>
          <div className="category-banner-dots">{banners.map((banner, index) => <button type="button" key={banner._id} className={index === bannerIndex ? 'active' : ''} onClick={() => setBannerIndex(index)} aria-label={`Banner ${index + 1}`} />)}</div>
        </div>}
        <div className="category-store-toolbar">
          <p><strong>{pagination.total}</strong> products found</p>
          <button type="button" onClick={() => setFilterOpen(true)}><SlidersHorizontal size={16} />Filter &amp; Sort</button>
        </div>
        {section('Crazy brand discounts', collections.discount, 'discount')}
        {section('Budget buys', collections.budget, 'budget')}
        {section('Best sellers', collections.bestsellers, 'bestsellers')}
        {section('Trending now', collections.trending, 'trending')}
        {section('New arrivals', collections.newArrivals, 'new-arrivals')}
        <section className="category-store-section category-explore">
          <div className="category-section-heading"><div><h2>Explore all products</h2><p>Every active product in this category</p></div></div>
          {loading ? <div className="catalogue-state"><span className="loading-spinner" /></div> :
            products.length ? <><div className="category-store-grid">{products.map((product) => <ProductCard key={product._id} product={product} />)}</div>
              {pagination.pages > 1 && <nav className="pagination">{Array.from({ length: pagination.pages }, (_, index) => index + 1).filter((page) => page === 1 || page === pagination.pages || Math.abs(page - pagination.page) <= 1).map((page) => <button type="button" key={page} className={page === pagination.page ? 'is-active' : ''} onClick={() => changePage(page)}>{page}</button>)}</nav>}</> :
            <div className="category-section-empty"><Search size={32} /><h3>No products found</h3><p>Clear or adjust your filters to see more products.</p></div>}
        </section>
      </div>
      <FilterSortModal open={filterOpen} initial={filters} categories={categories} brands={brands} onCancel={() => setFilterOpen(false)} onReset={() => setSearchParams({})} onApply={applyModal} />
    </div>
  );
}

export default CategoryStorePage;
