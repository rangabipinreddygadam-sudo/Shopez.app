import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

function CategoryNav() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories || [])).catch(() => setCategories([]));
  }, []);
  return (
    <nav className="category-nav" aria-label="Product categories">
      <div className="container category-nav__track">
        <button type="button" onClick={() => navigate('/products')}>
          <span className="category-more__dots">Y</span>
          <span>For You</span>
        </button>
        <button type="button" onClick={() => navigate('/classifieds')}>
          <span className="category-more__dots">OLX</span>
          <span>Classifieds</span>
        </button>
        {categories.map((category) => (
          <button type="button" key={category._id} onClick={() => navigate(`/category/${category.slug}`)}>
            {category.bannerImage ? <img src={category.bannerImage} alt="" /> : <span className="category-more__dots">{category.name.slice(0, 1)}</span>}
            <span>{category.name}</span>
          </button>
        ))}
        <button type="button" className="category-more" onClick={() => navigate('/products')}>
          <span className="category-more__dots">•••</span>
          <span>More <ChevronDown size={13} /></span>
        </button>
      </div>
    </nav>
  );
}

export default CategoryNav;
