import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

function FilterSortModal({ open, initial, categories, brands, onCancel, onApply, onReset }) {
  const [draft, setDraft] = useState(initial);
  const [brandSearch, setBrandSearch] = useState('');

  useEffect(() => {
    if (open) setDraft(initial);
  }, [open, initial]);

  if (!open) return null;

  const toggleValue = (name, value) => {
    const values = String(draft[name] || '').split(',').filter(Boolean);
    setDraft({
      ...draft,
      [name]: values.includes(value) ? values.filter((item) => item !== value).join(',') : [...values, value].join(','),
    });
  };

  const set = (name, value) => setDraft((current) => ({ ...current, [name]: value }));

  return (
    <div className="filter-modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <section className="filter-modal" role="dialog" aria-modal="true" aria-labelledby="filter-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="filter-modal-header">
          <h2 id="filter-modal-title">FILTER &amp; SORT</h2>
          <button type="button" onClick={onCancel} aria-label="Close filter dialogue"><X size={20} /></button>
        </header>
        <div className="filter-modal-content">
          <section>
            <h3>Sort by</h3>
            <select value={draft.sort || 'relevance'} onChange={(event) => set('sort', event.target.value)}>
              {[
                ['relevance','Recommended'],['popularity','Popularity'],['priceAsc','Price: Low to High'],
                ['priceDesc','Price: High to Low'],['new','Newest First'],['rating','Customer Rating'],
                ['discount','Highest Discount'],['views','Most Viewed'],
              ].map(([value,label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </section>
          <section>
            <h3>Product category</h3>
            <div className="filter-modal-options">
              {categories.map((category) => (
                <label key={category._id}>
                  <input type="checkbox" checked={String(draft.category || '').split(',').includes(category.name)} onChange={() => toggleValue('category', category.name)} />
                  <span>{category.name}</span><small>{category.productCount || ''}</small>
                </label>
              ))}
            </div>
          </section>
          <section>
            <h3>Price range</h3>
            <div className="filter-modal-price">
              <input type="number" min="0" placeholder="Minimum" value={draft.minPrice || ''} onChange={(event) => set('minPrice', event.target.value)} />
              <input type="number" min="0" placeholder="Maximum" value={draft.maxPrice || ''} onChange={(event) => set('maxPrice', event.target.value)} />
            </div>
            <input className="filter-modal-range" type="range" min="0" max="150000" step="500" value={draft.maxPrice || 150000} onChange={(event) => set('maxPrice', event.target.value)} />
            {[500,1000,5000,10000,30000,50000].map((value) => <button type="button" key={value} onClick={() => set('maxPrice', String(value))}>Up to ₹{value.toLocaleString('en-IN')}</button>)}
          </section>
          <section>
            <h3>Brand</h3>
            <input type="search" placeholder="Search brands" value={brandSearch} onChange={(event) => setBrandSearch(event.target.value)} />
            <div className="filter-modal-options">
              {brands.filter((brand) => (brand.name || brand).toLowerCase().includes(brandSearch.toLowerCase())).slice(0, 40).map((brand) => {
                const name = brand.name || brand;
                return <label key={name}><input type="checkbox" checked={String(draft.brand || '').split(',').includes(name)} onChange={() => toggleValue('brand', name)} /><span>{name}</span><small>{brand.count || ''}</small></label>;
              })}
            </div>
          </section>
          <section>
            <h3>Customer rating</h3>
            {[4,3,2,1].map((rating) => <label className="filter-modal-radio" key={rating}><input type="radio" name="rating" checked={draft.rating === String(rating)} onChange={() => set('rating', String(rating))} /><span>{'★'.repeat(rating)}{'☆'.repeat(5-rating)} &amp; above</span></label>)}
          </section>
          <section>
            <h3>Discount</h3>
            {[10,20,30,40,50,60].map((discount) => <label className="filter-modal-radio" key={discount}><input type="radio" name="discount" checked={draft.discount === String(discount)} onChange={() => set('discount', String(discount))} /><span>{discount}% or more</span></label>)}
          </section>
          <section>
            <h3>Availability</h3>
            <label className="filter-modal-radio"><input type="radio" name="inStock" checked={draft.inStock === 'true'} onChange={() => set('inStock', 'true')} /><span>In stock</span></label>
            <label className="filter-modal-radio"><input type="radio" name="inStock" checked={draft.inStock === 'false'} onChange={() => set('inStock', 'false')} /><span>Out of stock</span></label>
          </section>
          <section>
            <h3>Delivery</h3>
            {[['freeDelivery','Free delivery'],['fastDelivery','Fast delivery'],['new','Newly listed'],['bestSeller','Best sellers'],['trending','Trending']].map(([name,label]) =>
              <label className="filter-modal-radio" key={name}><input type="checkbox" checked={draft[name] === 'true'} onChange={(event) => set(name, event.target.checked ? 'true' : '')} /><span>{label}</span></label>
            )}
          </section>
        </div>
        <footer className="filter-modal-footer">
          <button type="button" onClick={onReset} className="filter-reset">Reset all</button>
          <button type="button" onClick={onCancel} className="filter-cancel">Cancel</button>
          <button type="button" onClick={() => onApply(draft)} className="filter-apply">Apply filters</button>
        </footer>
      </section>
    </div>
  );
}

export default FilterSortModal;
