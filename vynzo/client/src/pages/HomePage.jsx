import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, Tag, TrendingUp } from 'lucide-react';
import CategoryNav from '../components/CategoryNav';
import HeroBanner from '../components/HeroBanner';
import ProductSection from '../components/ProductSection';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';

function HomePage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [deals, setDeals] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const featuredLinks = [
    { title: "Today's deals", description: 'Discounted products selected for you', path: '/products?collection=discount', Icon: Tag },
    { title: 'Trending now', description: 'Popular picks from the catalogue', path: '/products?collection=trending', Icon: TrendingUp },
    { title: 'Just arrived', description: 'Take a look at the latest products', path: '/products?collection=new-arrivals', Icon: Sparkles },
  ];

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/categories'),
      api.get('/products/collections/discount', { params: { limit: 6 } }),
      api.get('/products/collections/bestsellers', { params: { limit: 6 } }),
      api.get('/products/collections/new-arrivals', { params: { limit: 6 } }),
    ]).then(([categoryData, discountData, bestsellerData, newData]) => {
      if (!active) return;
      setCategories(categoryData.data.categories || []);
      setDeals(discountData.data.products || []);
      setBestsellers(bestsellerData.data.products || []);
      setNewArrivals(newData.data.products || []);
    }).catch(() => {
      if (!active) return;
      setCategories([]);
      setDeals([]);
      setBestsellers([]);
      setNewArrivals([]);
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="storefront">
      <CategoryNav />
      <HeroBanner />
      <section className="home-offers container" aria-label="Featured collections">
        {featuredLinks.map(({ title, description, path, Icon }) => (
          <button type="button" className="home-offers__card" key={path} onClick={() => navigate(path)}>
            <span className="home-offers__icon"><Icon size={19} /></span>
            <span className="home-offers__copy"><strong>{title}</strong><small>{description}</small></span>
            <ArrowRight className="home-offers__arrow" size={17} />
          </button>
        ))}
      </section>
      <section className="category-showcase">
        <div className="container">
          <div className="section-heading"><div><h2>Shop by category</h2><p>Explore VYNZO collections</p></div></div>
          <div className="category-showcase__grid">
            {categories.map((category) => (
              <button type="button" key={category._id} onClick={() => navigate(`/category/${category.slug}`)}>
                <img src={category.bannerImage || 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=320&q=85'} alt={category.name} loading="lazy" />
                <span>{category.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      {deals.length > 0 && <ProductSection id="deals" title="Today's best deals" subtitle="Live discounts from VYNZO sellers" tone="deal" products={deals} viewAllTo="/products?collection=discount" />}
      {bestsellers.length > 0 && <ProductSection id="bestsellers" title="Bestselling products" subtitle="Most loved by VYNZO shoppers" products={bestsellers} viewAllTo="/products?collection=bestsellers" />}
      {newArrivals.length > 0 && <ProductSection id="arrivals" title="New arrivals" subtitle="Recently added to VYNZO" products={newArrivals} viewAllTo="/products?collection=new-arrivals" />}
    </div>
  );
}

export default HomePage;
