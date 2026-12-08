import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext({
  cartCount: 0,
  refreshCart: async () => {},
  resetCart: () => {}
});

export function CartProvider({ children }) {
  const { token, user } = useAuth();
  const [cartCount, setCartCount] = useState(0);

  const refreshCart = useCallback(async () => {
    if (!token || user?.role !== 'customer') {
      setCartCount(0);
      return;
    }
    try {
      const response = await api.get('/cart');
      setCartCount(Number(response.data?.totalQuantity || 0));
    } catch {
      // Keep current count if transient error occurs
    }
  }, [token, user?.role]);

  const resetCart = useCallback(() => {
    setCartCount(0);
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  return (
    <CartContext.Provider value={{ cartCount, refreshCart, resetCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
