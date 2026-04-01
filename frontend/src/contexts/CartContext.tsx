'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { Product } from '@/types';

interface CartItem extends Product {
  quantity: number;
  cartId?: number;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => Promise<boolean>;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [buyerId, setBuyerId] = useState<string | null>(null);

  const getCurrentBuyerId = () => {
    if (buyerId) return buyerId;
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (user.id) {
      const resolvedId = String(user.id);
      setBuyerId(resolvedId);
      return resolvedId;
    }
    return null;
  };

  // Load cart from DB on mount
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (user.id) {
      setBuyerId(user.id);
      fetchCart(user.id);
    }
  }, []);

  const fetchCart = async (id: string) => {
    try {
      const res = await fetch(`http://localhost:8000/api/cart?buyer_id=${id}`);
      const data = await res.json();
      if (data.success) {
        setItems(data.items);
      }
    } catch (err) {
      console.error('Failed to fetch cart:', err);
    }
  };

  const addToCart = async (product: Product, quantity = 1) => {
    const activeBuyerId = getCurrentBuyerId();
    if (!activeBuyerId) return false;

    const numericProductId = Number(product.id);
    const isNumericProductId = Number.isInteger(numericProductId);

    // Only products persisted in the backend can be added to cart/checkout.
    if (!isNumericProductId) {
      return false;
    }

    try {
      const res = await fetch('http://localhost:8000/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyer_id: activeBuyerId,
          product_id: numericProductId,
          quantity,
        }),
      });

      if (!res.ok) {
        return false;
      }

      await fetchCart(activeBuyerId);
      return true;
    } catch (err) {
      console.error('Failed to add to cart:', err);
      return false;
    }
  };

  const removeFromCart = async (productId: string) => {
    if (!buyerId) return;

    const item = items.find(i => i.id === productId);
    if (!item) return;

    if (!item.cartId) {
      setItems(prev => prev.filter(i => i.id !== productId));
      return;
    }

    try {
      await fetch(`http://localhost:8000/api/cart/${item.cartId}`, {
        method: 'DELETE',
      });
      fetchCart(buyerId);
    } catch (err) {
      console.error('Failed to remove from cart:', err);
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (!buyerId) return;

    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    const item = items.find(i => i.id === productId);
    if (!item) return;

    if (!item.cartId) {
      setItems(prev => prev.map(i => i.id === productId ? { ...i, quantity } : i));
      return;
    }

    try {
      await fetch(`http://localhost:8000/api/cart/${item.cartId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      });
      fetchCart(buyerId);
    } catch (err) {
      console.error('Failed to update quantity:', err);
    }
  };

  const clearCart = async () => {
    if (!buyerId) return;

    try {
      await fetch(`http://localhost:8000/api/cart?buyer_id=${buyerId}`, {
        method: 'DELETE',
      });
      setItems([]);
    } catch (err) {
      console.error('Failed to clear cart:', err);
    }
  };

  const total = items.reduce((sum, item) => {
    const price = item.discount ? item.price * (1 - item.discount / 100) : item.price;
    return sum + price * item.quantity;
  }, 0);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, total, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
