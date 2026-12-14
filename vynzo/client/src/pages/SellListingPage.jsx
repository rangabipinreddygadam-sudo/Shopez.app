import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../services/api';

const categories = ['Used Vehicles', 'Mobiles & Electronics', 'Furniture', 'Home Appliances', 'Property', 'Fashion', 'Sports', 'Books', 'Toys & Baby', 'Automotive Accessories', 'Local Services', 'Other'];

function SellListingPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', category: categories[0], price: '', negotiable: true,
    condition: 'Good', sellerType: 'Individual', state: '', district: '', city: '', pincode: '',
    approximateLocation: '', contactPreference: 'Chat', images: '',
  });

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/classifieds', {
        ...form,
        price: Number(form.price),
        images: form.images.split('\n').map((item) => item.trim()).filter(Boolean).slice(0, 10),
      });
      toast.success(data.message || 'Listing submitted');
      navigate('/dashboard/customer');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sell-listing-page">
      <div className="container">
        <div className="sell-heading"><div><small>VYNZO Classifieds</small><h1>Post a listing</h1></div></div>
        <form onSubmit={submit} className="sell-listing-form">
          <section><h2>Item details</h2><label><span>Listing title</span><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required maxLength="140" /></label>
            <label><span>Description</span><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required maxLength="5000" /></label>
            <div className="sell-form-grid"><label><span>Category</span><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
              <label><span>Condition</span><select value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })}>{['Brand New','Like New','Good','Fair','Refurbished'].map((condition) => <option key={condition}>{condition}</option>)}</select></label>
              <label><span>Asking price</span><input type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label>
            </div>
            <label className="sell-check"><input type="checkbox" checked={form.negotiable} onChange={(event) => setForm({ ...form, negotiable: event.target.checked })} />Price is negotiable</label>
          </section>
          <section><h2>Location and seller</h2><div className="sell-form-grid">
            <label><span>State</span><input value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} required /></label>
            <label><span>District</span><input value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} required /></label>
            <label><span>City / area</span><input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} required /></label>
            <label><span>PIN code</span><input value={form.pincode} onChange={(event) => setForm({ ...form, pincode: event.target.value.replace(/[^0-9]/g, '').slice(0, 6) })} required pattern="[1-9][0-9]{5}" /></label>
          </div>
            <label><span>Approximate location</span><input value={form.approximateLocation} onChange={(event) => setForm({ ...form, approximateLocation: event.target.value })} placeholder="Area or landmark only" /></label>
            <div className="sell-form-grid"><label><span>Seller type</span><select value={form.sellerType} onChange={(event) => setForm({ ...form, sellerType: event.target.value })}><option>Individual</option><option>Verified Business</option></select></label>
              <label><span>Contact preference</span><select value={form.contactPreference} onChange={(event) => setForm({ ...form, contactPreference: event.target.value })}><option>Chat</option><option>Phone</option></select></label></div>
          </section>
          <section><h2>Images</h2><label><span>Upload images</span><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={async (event) => {
            const files = Array.from(event.target.files || []).slice(0, 10);
            if (!files.length) return;
            const upload = new FormData();
            files.forEach((file) => upload.append('images', file));
            setUploading(true);
            try {
              const { data } = await api.post('/classifieds/upload-images', upload, { headers: { 'Content-Type': 'multipart/form-data' } });
              setForm((current) => ({ ...current, images: [...current.images.split('\n').filter(Boolean), ...data.urls].join('\n') }));
            } catch (error) {
              toast.error(error.message);
            } finally {
              setUploading(false);
            }
          }} /></label><label><span>Image URLs, one per line</span><textarea value={form.images} onChange={(event) => setForm({ ...form, images: event.target.value })} placeholder="https://example.com/image-1.jpg&#10;https://example.com/image-2.jpg" /></label>{uploading && <small>Uploading images...</small>}<small>Private contact details will not be displayed on listings.</small></section>
          <button type="submit" className="sell-submit" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit listing for approval'}</button>
        </form>
      </div>
    </div>
  );
}

export default SellListingPage;
