import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/ProtectedRoute';

const HomePage = lazy(() => import('../pages/HomePage'));
const CataloguePage = lazy(() => import('../pages/CataloguePage'));
const CategoryStorePage = lazy(() => import('../pages/CategoryStorePage'));
const ProductDetailsPage = lazy(() => import('../pages/ProductDetailsPage'));
const CartPage = lazy(() => import('../pages/CartPage'));
const WishlistPage = lazy(() => import('../pages/WishlistPage'));
const AuthPage = lazy(() => import('../pages/AuthPage'));
const PasswordPage = lazy(() => import('../pages/PasswordPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const CheckoutPage = lazy(() => import('../pages/CheckoutPage'));
const ClassifiedsPage = lazy(() => import('../pages/ClassifiedsPage'));
const SellListingPage = lazy(() => import('../pages/SellListingPage'));

function RouteLoader() {
  return <div className="catalogue-state"><span className="loading-spinner" /><p>Loading VYNZO...</p></div>;
}

function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<CataloguePage />} />
        <Route path="/category/:slug" element={<CategoryStorePage />} />
        <Route path="/classifieds" element={<ClassifiedsPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/sell" element={<SellListingPage />} />
        </Route>
        <Route path="/product/:id" element={<ProductDetailsPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/admin/login" element={<AuthPage mode="admin" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/forgot-password" element={<PasswordPage />} />
        <Route path="/reset-password" element={<PasswordPage />} />
        <Route element={<ProtectedRoute roles={['customer']} />}>
          <Route path="/dashboard/customer" element={<DashboardPage role="customer" />} />
        </Route>
        <Route element={<ProtectedRoute roles={['seller']} />}>
          <Route path="/dashboard/seller" element={<DashboardPage role="seller" />} />
        </Route>
        <Route element={<ProtectedRoute roles={['administrator']} />}>
          <Route path="/dashboard/administrator" element={<DashboardPage role="administrator" />} />
        </Route>
        <Route element={<ProtectedRoute roles={['delivery_partner']} />}>
          <Route path="/dashboard/delivery_partner" element={<DashboardPage role="delivery_partner" />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<CheckoutPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}

export default AppRoutes;
