import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BarChart3, Bell, Heart, MapPin, PackageCheck, ShoppingBag, Truck, UserRound } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../context/useAuth';
import api from '../services/api';
import { toast } from 'react-toastify';
import { useStore } from '../context/useStore';

const roleNames = {
  customer: 'Customer',
  administrator: 'Administrator',
  seller: 'Seller',
  delivery_partner: 'Delivery Partner',
};

function DashboardPage({ role: routeRole }) {
  const { role: pathRole } = useParams();
  const role = routeRole || pathRole;
  const { user, logout } = useAuth();
  const { wishlist } = useStore();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [customerSection, setCustomerSection] = useState('overview');
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '', avatar: user?.avatar || '' });
  const [addressForm, setAddressForm] = useState({ name: user?.name || '', phone: '', line1: '', city: '', state: '', pincode: '' });
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [overview, setOverview] = useState({ users: 0, products: 0, orders: 0, pendingPayments: 0 });
  const [assignments, setAssignments] = useState([]);
  const [sellerProduct, setSellerProduct] = useState({ title: '', brand: '', category: 'Electronics', price: '', originalPrice: '', stockQuantity: '', image: '', description: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [classifiedListings, setClassifiedListings] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [banners, setBanners] = useState([]);
  const [bannerForm, setBannerForm] = useState({ title: '', subtitle: '', image: '', categorySlug: '', active: true, sortOrder: 0 });
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [adminProducts, setAdminProducts] = useState([]);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminSection, setAdminSection] = useState('overview');
  const [adminDataReady, setAdminDataReady] = useState(false);
  const [adminLoadError, setAdminLoadError] = useState('');
  const [adminReload, setAdminReload] = useState(0);

  useEffect(() => {
    if (!user) return;
    if (user.role !== role) navigate(`/dashboard/${user.role}`, { replace: true });
  }, [role, user, navigate]);

  useEffect(() => {
    if (role !== 'customer') return;
    api.get('/account/addresses').then(({ data }) => setAddresses(data.addresses || [])).catch(() => setAddresses([]));
    api.get('/orders').then(({ data }) => setOrders(data.orders || [])).catch(() => setOrders([]));
    api.get('/notifications').then(({ data }) => setNotifications(data.notifications || [])).catch(() => setNotifications([]));
    api.get('/classifieds/mine/listings').then(({ data }) => setClassifiedListings(data.listings || [])).catch(() => setClassifiedListings([]));
    api.get('/classifieds/inquiries/seller').then(({ data }) => setInquiries(data.inquiries || [])).catch(() => setInquiries([]));
  }, [role]);
  useEffect(() => {
    if (role === 'administrator') {
      let active = true;
      const loadAdminData = async () => {
        try {
          const [
            overviewResponse,
            bannerResponse,
            categoryResponse,
            brandResponse,
            productResponse,
            userResponse,
            assignmentResponse,
          ] = await Promise.all([
            api.get('/admin/overview'),
            api.get('/admin/banners'),
            api.get('/admin/categories'),
            api.get('/admin/brands'),
            api.get('/admin/products?limit=30'),
            api.get('/admin/users'),
            api.get('/delivery/assignments'),
          ]);
          if (!active) return;
          setOverview(overviewResponse.data.overview);
          setBanners(bannerResponse.data.banners || []);
          setCategories(categoryResponse.data.categories || []);
          setBrands(brandResponse.data.brands || []);
          setAdminProducts(productResponse.data.products || []);
          setAdminUsers(userResponse.data.users || []);
          setAssignments(assignmentResponse.data.orders || []);
          setAdminLoadError('');
        } catch (error) {
          if (active) setAdminLoadError(error.message || 'Unable to load administrator data');
        } finally {
          if (active) setAdminDataReady(true);
        }
      };
      loadAdminData();
      return () => { active = false; };
    }
    if (role === 'delivery_partner') {
      api.get('/delivery/assignments')
        .then(({ data }) => setAssignments(data.orders || []))
        .catch((error) => toast.error(error.message || 'Unable to load delivery assignments'));
    }
  }, [role, adminReload]);

  const saveProfile = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.patch('/account/profile', profile);
      toast.success('Profile updated');
      setProfile({ name: data.user.name, phone: data.user.phone, avatar: data.user.avatar });
    } catch (error) {
      toast.error(error.message);
    }
  };

  const addAddress = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.post('/account/addresses', addressForm);
      setAddresses(data.addresses);
      setAddressForm({ name: user.name, phone: '', line1: '', city: '', state: '', pincode: '' });
      toast.success('Address added');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const removeAddress = async (addressId) => {
    try {
      const { data } = await api.delete(`/account/addresses/${addressId}`);
      setAddresses(data.addresses);
      toast.info('Address removed');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const setDefaultAddress = async (addressId) => {
    try {
      const { data } = await api.patch(`/account/addresses/${addressId}`, { isDefault: true });
      setAddresses(data.addresses);
      toast.success('Default address updated');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    try {
      await api.patch('/account/password', passwordForm);
      setPasswordForm({ currentPassword: '', newPassword: '' });
      toast.success('Password changed successfully');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const createBanner = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.post('/admin/banners', { ...bannerForm, sortOrder: Number(bannerForm.sortOrder) });
      setBanners((current) => [data.banner, ...current]);
      setBannerForm({ title: '', subtitle: '', image: '', categorySlug: '', active: true, sortOrder: 0 });
      toast.success('Banner created');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const updateAdminUserStatus = async (targetUser) => {
    const userId = targetUser._id || targetUser.id;
    const isActive = !targetUser.isActive;
    try {
      const { data } = await api.patch(`/admin/users/${userId}/status`, { isActive });
      setAdminUsers((current) => current.map((item) => (
        String(item._id || item.id) === String(userId) ? { ...item, ...data.user } : item
      )));
      toast.success(isActive ? 'User account enabled' : 'User account disabled');
    } catch (error) {
      toast.error(error.message || 'Unable to update user account');
    }
  };

  const createSellerProduct = async (event) => {
    event.preventDefault();
    try {
      await api.post('/seller/products', {
        ...sellerProduct,
        price: Number(sellerProduct.price),
        originalPrice: Number(sellerProduct.originalPrice),
        stockQuantity: Number(sellerProduct.stockQuantity),
      });
      toast.success('Product created');
      setSellerProduct({ title: '', brand: '', category: 'Electronics', price: '', originalPrice: '', stockQuantity: '', image: '', description: '' });
    } catch (error) {
      toast.error(error.message);
    }
  };

  const signOut = async () => {
    await logout();
    navigate('/');
  };

  const chartData = [
    { name: 'Users', sales: overview.users },
    { name: 'Products', sales: overview.products },
    { name: 'Orders', sales: overview.orders },
    { name: 'Deliveries', sales: assignments.length },
  ];

  return (
    <div className={`dashboard-page ${role === 'administrator' ? 'admin-dashboard-page' : ''}`}>
      <aside className="dashboard-sidebar">
        <div className="dashboard-user"><div>{user?.name?.slice(0, 1) || 'V'}</div><span><small>{roleNames[role]} account</small><strong>{user?.name}</strong></span></div>
        <nav aria-label={role === 'administrator' ? 'Administrator sections' : 'Dashboard sections'}>
          <button
            type="button"
            className={role === 'administrator' ? (adminSection === 'overview' ? 'active' : '') : role === 'customer' ? (customerSection === 'overview' ? 'active' : '') : 'active'}
            aria-current={(role === 'administrator' && adminSection === 'overview') || (role === 'customer' && customerSection === 'overview') ? 'page' : undefined}
            onClick={role === 'administrator' ? () => setAdminSection('overview') : role === 'customer' ? () => setCustomerSection('overview') : undefined}
          ><BarChart3 size={17} />Overview</button>
          {role === 'customer' && <>
            <button type="button" className={customerSection === 'orders' ? 'active' : ''} aria-current={customerSection === 'orders' ? 'page' : undefined} onClick={() => setCustomerSection('orders')}><ShoppingBag size={17} />My orders</button>
            <button type="button" onClick={() => navigate('/wishlist')}><Heart size={17} />Wishlist</button>
            <button type="button" className={customerSection === 'addresses' ? 'active' : ''} aria-current={customerSection === 'addresses' ? 'page' : undefined} onClick={() => setCustomerSection('addresses')}><MapPin size={17} />Addresses</button>
            <button type="button" className={customerSection === 'notifications' ? 'active' : ''} aria-current={customerSection === 'notifications' ? 'page' : undefined} onClick={() => setCustomerSection('notifications')}><Bell size={17} />Notifications</button>
          </>}
          {role === 'seller' && <><button type="button"><PackageCheck size={17} />Products</button><button type="button"><ShoppingBag size={17} />Orders</button><button type="button"><Truck size={17} />Inventory</button></>}
          {role === 'administrator' && <>
            <button type="button" className={adminSection === 'users' ? 'active' : ''} aria-current={adminSection === 'users' ? 'page' : undefined} onClick={() => setAdminSection('users')}><UserRound size={17} />Users</button>
            <button type="button" className={adminSection === 'catalogue' ? 'active' : ''} aria-current={adminSection === 'catalogue' ? 'page' : undefined} onClick={() => setAdminSection('catalogue')}><PackageCheck size={17} />Catalogue</button>
            <button type="button" className={adminSection === 'logistics' ? 'active' : ''} aria-current={adminSection === 'logistics' ? 'page' : undefined} onClick={() => setAdminSection('logistics')}><Truck size={17} />Logistics</button>
          </>}
          {role === 'delivery_partner' && <><button type="button"><PackageCheck size={17} />Assignments</button><button type="button"><Truck size={17} />In transit</button></>}
          <button type="button" onClick={signOut} className="dashboard-logout">Sign out</button>
        </nav>
      </aside>
      <main className="dashboard-main">
        <div className="dashboard-heading">
          <div>
            <small>{roleNames[role]} dashboard</small>
            <h1>{role === 'administrator'
              ? { overview: 'Overview', users: 'User management', catalogue: 'Catalogue management', logistics: 'Logistics' }[adminSection]
              : role === 'customer' && customerSection !== 'overview'
                ? { orders: 'My orders', addresses: 'Addresses', notifications: 'Notifications' }[customerSection]
                : `Good day, ${user?.name?.split(' ')[0]}`}</h1>
            {role === 'administrator' && <p className="admin-section-description">Manage VYNZO users, products, banners, and delivery activity.</p>}
          </div>
          <Bell size={20} />
        </div>
        {role === 'customer' ? (
          <div className="customer-dashboard">
            {customerSection === 'overview' && <>
              <div className="dashboard-stats">
                <article><ShoppingBag size={20} /><span><small>Orders</small><strong>{orders.length}</strong></span></article>
                <article><Heart size={20} /><span><small>Wishlist</small><strong>{wishlist.length}</strong></span></article>
                <article><MapPin size={20} /><span><small>Addresses</small><strong>{addresses.length}</strong></span></article>
              </div>
              <section className="dashboard-panel"><h2>Profile</h2><form onSubmit={saveProfile} className="profile-form"><label><span>Name</span><input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label><label><span>Phone</span><input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label><button type="submit">Save profile</button></form></section>
              <section className="dashboard-panel"><h2>Change password</h2><form onSubmit={changePassword} className="profile-form"><label><span>Current password</span><input type="password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })} required /></label><label><span>New password</span><input type="password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })} required minLength="8" /></label><button type="submit">Update password</button></form></section>
              <section className="dashboard-panel"><h2>My classifieds</h2>{classifiedListings.length ? <div className="address-list">{classifiedListings.map((listing) => <article key={listing._id}><strong>{listing.title}</strong><p>{listing.status} · ₹{listing.price} · {listing.city}</p><button type="button" onClick={async () => { try { await api.delete(`/classifieds/${listing._id}`); setClassifiedListings((current) => current.filter((item) => item._id !== listing._id)); toast.success('Listing deleted'); } catch (error) { toast.error(error.message); } }}>Delete</button></article>)}</div> : <p>No listings yet.</p>}<button type="button" onClick={() => navigate('/sell')}>Post a listing</button></section>
              {inquiries.length > 0 && <section className="dashboard-panel"><h2>Listing inquiries</h2><div className="address-list">{inquiries.map((item) => <article key={item._id}><strong>{item.listing?.title || 'Listing'}</strong><p>{item.buyer?.name || 'Buyer'}: {item.message}</p></article>)}</div></section>}
            </>}
            {customerSection === 'orders' && <section className="dashboard-panel">
              <h2>My orders</h2>
              {orders.length > 0
                ? <div className="address-list">{orders.slice(0, 6).map((order) => <article key={order._id}><strong>{order.orderNumber}</strong><p>{order.orderStatus} · {order.paymentStatus} · ₹{order.total}</p><button type="button" onClick={async () => { try { const { data } = await api.post(`/orders/${order._id}/cancel`); setOrders((current) => current.map((item) => item._id === order._id ? data.order : item)); toast.success('Order cancelled'); } catch (error) { toast.error(error.message); } }}>{['placed','confirmed','packed'].includes(order.orderStatus) ? 'Cancel order' : 'Track order'}</button></article>)}</div>
                : <p>You have no orders yet.</p>}
            </section>}
            {customerSection === 'addresses' && <>
              <section className="dashboard-panel"><h2>Add address</h2><form onSubmit={addAddress} className="address-form">
                {['name','phone','line1','city','state','pincode'].map((field) => <label key={field}><span>{field === 'line1' ? 'Address' : field[0].toUpperCase() + field.slice(1)}</span><input value={addressForm[field]} onChange={(event) => setAddressForm({ ...addressForm, [field]: event.target.value })} required={['line1','city','state','pincode'].includes(field)} /></label>)}
                <button type="submit">Add address</button>
              </form></section>
              <section className="dashboard-panel"><h2>Saved addresses</h2>{addresses.length > 0
                ? <div className="address-list">{addresses.map((address) => <article key={address._id}><strong>{address.name}</strong><p>{address.line1}, {address.city}, {address.state} - {address.pincode}</p>{address.isDefault ? <small>Default</small> : <button type="button" onClick={() => setDefaultAddress(address._id)}>Set default</button>}<button type="button" onClick={() => removeAddress(address._id)}>Remove</button></article>)}</div>
                : <p>No saved addresses yet.</p>}</section>
            </>}
            {customerSection === 'notifications' && <section className="dashboard-panel">
              <h2>Notifications</h2>
              {notifications.length > 0
                ? <div className="address-list">{notifications.map((item) => <article key={item._id}><strong>{item.title}</strong><p>{item.message}</p></article>)}</div>
                : <p>You have no notifications.</p>}
            </section>}
          </div>
        ) : role === 'administrator' ? (
          <div className="operations-dashboard admin-dashboard">
            {!adminDataReady && <section className="dashboard-panel admin-dashboard-state" role="status">Loading administrator data...</section>}
            {adminDataReady && adminLoadError && (
              <section className="dashboard-panel admin-dashboard-state" role="alert">
                <h2>Administrator data could not be loaded</h2>
                <p>{adminLoadError}</p>
                <button type="button" onClick={() => {
                  setAdminLoadError('');
                  setAdminDataReady(false);
                  setAdminReload((current) => current + 1);
                }}>Try again</button>
              </section>
            )}
            {adminDataReady && !adminLoadError && adminSection === 'overview' && (
              <>
                <div className="dashboard-stats admin-summary-stats">
                  <article><UserRound size={20} /><span><small>Users</small><strong>{overview.users}</strong></span></article>
                  <article><PackageCheck size={20} /><span><small>Products</small><strong>{overview.products}</strong></span></article>
                  <article><ShoppingBag size={20} /><span><small>Orders</small><strong>{overview.orders}</strong></span></article>
                  <article><Bell size={20} /><span><small>Pending payments</small><strong>{overview.pendingPayments}</strong></span></article>
                </div>
                <section className="dashboard-chart">
                  <h2>Marketplace activity</h2>
                  <div><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="sales" fill="#2563EB" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer></div>
                </section>
              </>
            )}
            {adminDataReady && !adminLoadError && adminSection === 'users' && (
              <section className="dashboard-panel">
                <div className="admin-panel-heading">
                  <div><h2>Registered users</h2><p>{adminUsers.length} accounts · newest first</p></div>
                </div>
                {adminUsers.length ? (
                  <div className="admin-user-list-wrap">
                    <div className="admin-user-list" role="table" aria-label="Registered users">
                      <div className="admin-user-row admin-user-head" role="row">
                        <span role="columnheader">Account</span><span role="columnheader">Role</span><span role="columnheader">Status</span><span role="columnheader">Action</span>
                      </div>
                      {adminUsers.map((adminUser) => {
                        const adminUserId = String(adminUser._id || adminUser.id);
                        const isCurrentUser = adminUserId === String(user?.id);
                        return (
                          <div className="admin-user-row" role="row" key={adminUserId}>
                            <span className="admin-user-identity"><strong>{adminUser.name}</strong><small>{adminUser.email}</small></span>
                            <span className="admin-user-role">{roleNames[adminUser.role] || adminUser.role}</span>
                            <span><small className={`admin-status-badge ${adminUser.isActive ? 'is-active' : 'is-disabled'}`}>{adminUser.isActive ? 'Active' : 'Disabled'}</small></span>
                            <button type="button" disabled={isCurrentUser} title={isCurrentUser ? 'You cannot disable your own account' : undefined} onClick={() => updateAdminUserStatus(adminUser)}>
                              {isCurrentUser ? 'Current admin' : adminUser.isActive ? 'Disable' : 'Enable'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : <div className="admin-empty-state">No user accounts found.</div>}
              </section>
            )}
            {adminDataReady && !adminLoadError && adminSection === 'catalogue' && (
              <>
                <section className="dashboard-panel">
                  <h2>Homepage banners</h2>
                  <form onSubmit={createBanner} className="address-form">
                    {['title','subtitle','image','categorySlug','sortOrder'].map((field) => <label key={field}><span>{field === 'sortOrder' ? 'Sort order' : field === 'categorySlug' ? 'Category slug' : field[0].toUpperCase() + field.slice(1)}</span><input type={field === 'sortOrder' ? 'number' : 'text'} value={bannerForm[field]} onChange={(event) => setBannerForm({ ...bannerForm, [field]: event.target.value })} required={['title','image'].includes(field)} /></label>)}
                    <label><span>Status</span><select value={bannerForm.active ? 'true' : 'false'} onChange={(event) => setBannerForm({ ...bannerForm, active: event.target.value === 'true' })}><option value="true">Active</option><option value="false">Inactive</option></select></label>
                    <button type="submit">Create banner</button>
                  </form>
                  {banners.length ? (
                    <div className="address-list">{banners.map((banner) => <article key={banner._id}><strong>{banner.title}</strong><p>{banner.categorySlug || 'All categories'} · Order {banner.sortOrder} · {banner.active ? 'Active' : 'Inactive'}</p><button type="button" onClick={async () => { try { const { data } = await api.patch(`/admin/banners/${banner._id}`, { active: !banner.active }); setBanners((current) => current.map((item) => item._id === banner._id ? data.banner : item)); } catch (error) { toast.error(error.message); } }}>{banner.active ? 'Deactivate' : 'Activate'}</button><button type="button" onClick={async () => { try { await api.delete(`/admin/banners/${banner._id}`); setBanners((current) => current.filter((item) => item._id !== banner._id)); toast.success('Banner deleted'); } catch (error) { toast.error(error.message); } }}>Delete</button></article>)}</div>
                  ) : <div className="admin-empty-state">No homepage banners yet.</div>}
                </section>
                <div className="admin-catalogue-columns">
                  <section className="dashboard-panel">
                    <h2>Categories</h2>
                    <div className="address-list admin-visual-list admin-category-list">{categories.map((category) => <article key={category._id}>
                      {category.bannerImage
                        ? <img src={category.bannerImage} alt={category.name} loading="lazy" />
                        : <div className="admin-visual-placeholder" aria-hidden="true">{category.name.slice(0, 1)}</div>}
                      <div className="admin-visual-copy"><strong>{category.name}</strong><p>{category.slug} · {(category.subcategories || []).length} subcategories</p></div>
                    </article>)}</div>
                    {!categories.length && <div className="admin-empty-state">No categories found.</div>}
                  </section>
                  <section className="dashboard-panel">
                    <h2>Brands</h2>
                    <div className="address-list">{brands.map((brand) => <article key={brand._id}><strong>{brand.name}</strong><p>{brand.active ? 'Active brand' : 'Inactive brand'} · {brand.slug}</p></article>)}</div>
                    {!brands.length && <div className="admin-empty-state">No brands found.</div>}
                  </section>
                </div>
                <section className="dashboard-panel">
                  <h2>Product moderation</h2>
                  {adminProducts.length ? (
                    <div className="address-list admin-visual-list">{adminProducts.map((product) => <article key={product._id}>
                      {product.image
                        ? <img src={product.image} alt={product.title} loading="lazy" />
                        : <div className="admin-visual-placeholder" aria-hidden="true">{product.title.slice(0, 1)}</div>}
                      <div className="admin-visual-copy">
                        <strong>{product.title}</strong>
                        <p>{product.approved ? 'Approved' : 'Pending approval'} · {product.active ? 'Visible' : 'Hidden'} · ₹{product.price}</p>
                        <div className="admin-product-actions">
                          <button type="button" onClick={async () => { try { const { data } = await api.patch(`/admin/products/${product._id}`, { approved: !product.approved, active: !product.approved }); setAdminProducts((current) => current.map((item) => item._id === product._id ? data.product : item)); toast.success(data.product.approved ? 'Product approved' : 'Product returned to review'); } catch (error) { toast.error(error.message); } }}>{product.approved ? 'Hide / unapprove' : 'Approve'}</button>
                          <button type="button" onClick={async () => { try { const { data } = await api.patch(`/admin/products/${product._id}`, { featured: !product.featured }); setAdminProducts((current) => current.map((item) => item._id === product._id ? data.product : item)); toast.success(data.product.featured ? 'Product featured' : 'Product removed from featured'); } catch (error) { toast.error(error.message); } }}>{product.featured ? 'Unfeature' : 'Feature'}</button>
                        </div>
                      </div>
                    </article>)}</div>
                  ) : <div className="admin-empty-state">No products found for moderation.</div>}
                </section>
              </>
            )}
            {adminDataReady && !adminLoadError && adminSection === 'logistics' && (
              <section className="dashboard-panel">
                <div className="admin-panel-heading">
                  <div><h2>Delivery assignments</h2><p>{assignments.length} orders currently in the delivery queue</p></div>
                </div>
                {assignments.length ? (
                  <div className="address-list">{assignments.map((order) => <article key={order._id}><strong>{order.orderNumber}</strong><p>{order.orderStatus?.replace(/_/g, ' ')} · {order.customer?.name || 'Customer'} · {order.address?.city || 'Location unavailable'}{order.address?.pincode ? `, ${order.address.pincode}` : ''}</p></article>)}</div>
                ) : <div className="admin-empty-state">There are no active delivery assignments.</div>}
              </section>
            )}
          </div>
        ) : (
          <div className="operations-dashboard">
            {role === 'seller' && <section className="dashboard-panel"><h2>Create product</h2><form onSubmit={createSellerProduct} className="address-form">
              {['title','brand','category','price','originalPrice','stockQuantity','image'].map((field) => <label key={field}><span>{field === 'originalPrice' ? 'Original price' : field === 'stockQuantity' ? 'Stock quantity' : field[0].toUpperCase() + field.slice(1)}</span><input value={sellerProduct[field]} onChange={(event) => setSellerProduct({ ...sellerProduct, [field]: event.target.value })} required /></label>)}
              <button type="submit">Create product</button>
            </form></section>}
            {role === 'delivery_partner' && <section className="dashboard-panel"><h2>Delivery assignments</h2>{assignments.length ? <div className="address-list">{assignments.map((order) => <article key={order._id}><strong>{order.orderNumber}</strong><p>{order.orderStatus?.replace(/_/g, ' ')} · {order.address?.city} - {order.address?.pincode}</p></article>)}</div> : <div className="admin-empty-state">No delivery assignments right now.</div>}</section>}
            <section className="dashboard-chart"><h2>Activity overview</h2><div><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="sales" fill="#2563EB" radius={[6,6,0,0]} /></BarChart></ResponsiveContainer></div></section>
          </div>
        )}
      </main>
    </div>
  );
}

export default DashboardPage;
