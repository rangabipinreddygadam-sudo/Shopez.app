import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ProductCard from './ProductCard';

function ProductSection({ id, title, subtitle, products, tone = 'white', viewAllTo = '/products' }) {
  const navigate = useNavigate();

  return (
    <section className={`product-section product-section--${tone}`} id={id}>
      <div className="container">
        <div className="section-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" onClick={() => navigate(viewAllTo)}>View all <ArrowRight size={16} /></button>
        </div>
        <div className="product-grid">
          {products.map((product) => <ProductCard key={product._id || product.id} product={product} />)}
        </div>
      </div>
    </section>
  );
}

export default ProductSection;
