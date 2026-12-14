import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [cartTotals, setCartTotals] = useState({ subtotal: 0, delivery: 0, total: 0 });

  useEffect(() => {
    Promise.all([api.get('/cart'), api.get('/wishlist')])
      .then(([cartResponse, wishlistResponse]) => {
        const cartData = cartResponse.data.cart;
        setCart(cartData.items || []);
        setCartTotals({ subtotal: cartData.subtotal, delivery: cartData.delivery, total: cartData.total });
        setWishlist(wishlistResponse.data.products || []);
      })
      .catch(() => {});
  }, []);

  const applyCart = useCallback((cart) => {
    setCart(cart.items || []);
    setCartTotals({ subtotal: cart.subtotal, delivery: cart.delivery, total: cart.total });
  }, []);

  const addToCart = useCallback(async (product, quantity = 1) => {
    try {
      const productId = product._id || product.id;
      const { data } = await api.post('/cart/items', { productId, quantity });
      applyCart(data.cart);
      toast.success(`${product.title} added to bag`);
    } catch (error) {
      toast.error(error.message || 'Could not add to bag');
    }
  }, [applyCart]);

  const updateCartItem = useCallback(async (productId, updates) => {
    try {
      const { data } = await api.patch(`/cart/items/${productId}`, updates);
      applyCart(data.cart);
    } catch (error) {
      toast.error(error.message || 'Could not update cart');
    }
  }, [applyCart]);

  const removeCartItem = useCallback(async (productId) => {
    try {
      const { data } = await api.delete(`/cart/items/${productId}`);
      applyCart(data.cart);
      toast.info('Removed from bag');
    } catch (error) {
      toast.error(error.message || 'Could not remove item');
    }
  }, [applyCart]);

  const toggleWishlist = useCallback(async (product) => {
    try {
      const productId = product._id || product.id;
      const exists = wishlist.some((item) => (item._id || item.id) === productId);
      const { data } = await api.post('/wishlist/items', { productId });
      setWishlist(data.products || []);
      toast[exists ? 'info' : 'success'](exists ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (error) {
      toast.error(error.message || 'Could not update wishlist');
    }
  }, [wishlist]);

  const moveWishlistToCart = useCallback(async (product) => {
    await addToCart(product, 1);
    if (wishlist.some((item) => (item._id || item.id) === (product._id || product.id))) {
      await toggleWishlist(product);
    }
  }, [addToCart, toggleWishlist, wishlist]);

  const value = useMemo(
    () => ({ cart, wishlist, cartTotals, addToCart, updateCartItem, removeCartItem, toggleWishlist, moveWishlistToCart }),
    [cart, wishlist, cartTotals, addToCart, updateCartItem, removeCartItem, toggleWishlist, moveWishlistToCart],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider');
  return context;
}
