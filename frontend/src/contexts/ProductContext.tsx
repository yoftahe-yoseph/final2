'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product } from '@/types';
import { api } from '@/utils/api';
import { mockProducts } from '@/mock-data/products';

interface ProductContextType {
  products: Product[];
  addProduct: (product: Partial<Product>) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  refreshProducts: () => Promise<void>;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

const localImagePool = [
  '/artisan-products/artisan-product-01.jpg',
  '/artisan-products/artisan-product-02.jpg',
  '/artisan-products/artisan-product-03.jpg',
  '/artisan-products/artisan-product-04.jpg',
  '/artisan-products/artisan-product-05.jpg',
  '/artisan-products/artisan-product-06.jpg',
  '/artisan-products/artisan-product-07.jpg',
  '/artisan-products/artisan-product-08.jpg',
  '/artisan-products/artisan-product-09.jpg',
  '/artisan-products/artisan-product-10.jpg',
  '/artisan-products/artisan-product-11.jpg',
  '/artisan-products/artisan-product-12.jpg',
  '/artisan-products/artisan-product-13.jpg',
  '/artisan-products/artisan-product-14.jpg',
  '/artisan-products/artisan-product-15.jpg',
  '/artisan-products/artisan-product-16.jpg',
  '/artisan-products/artisan-product-17.jpg',
  '/artisan-products/artisan-product-18.jpg',
  '/artisan-products/artisan-product-19.jpg',
  '/artisan-products/artisan-product-20.jpg',
  '/artisan-products/artisan-product-21.jpg',
  '/artisan-products/artisan-product-22.jpg',
  '/artisan-products/artisan-product-23.jpg',
  '/artisan-products/artisan-product-24.jpg',
  '/artisan-products/artisan-product-25.jpg',
  '/artisan-products/artisan-product-26.jpg',
  '/artisan-products/artisan-product-27.jpg',
  '/artisan-products/artisan-product-28.jpg',
  '/artisan-products/artisan-product-29.jpg',
];

type ProductInput = Partial<Product> & {
  artisan_id?: string;
  artisan_name?: string;
  artisan_location?: string;
  is_active?: boolean;
  created_at?: string;
};

const sortProductsByNewest = (items: Product[]) => {
  return [...items].sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    return bTime - aTime;
  });
};

const hashString = (value: string) => value.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

const pickLocalImage = (p: ProductInput) => {
  const source = String(p.id ?? p.name ?? Date.now());
  const hash = hashString(source);
  return localImagePool[hash % localImagePool.length];
};

const normalizeImages = (images: unknown, fallback: string): string[] => {
  if (Array.isArray(images)) {
    return images.length > 0 ? images.map(String) : [fallback];
  }

  if (typeof images === 'string') {
    try {
      const parsed = JSON.parse(images);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(String);
      }
    } catch {
      // Ignore parse errors and fallback to defaults below.
    }
  }

  return [fallback];
};

const normalizeProduct = (p: ProductInput): Product => ({
  id: String(p.id),
  name: p.name,
  description: p.description,
  price: Number(p.price ?? 0),
  discount: p.discount ? Number(p.discount) : undefined,
  category: p.category,
  images: normalizeImages(p.images, pickLocalImage(p)),
  artisanId: String(p.artisanId ?? p.artisan_id ?? '1'),
  artisanName: p.artisanName ?? p.artisan_name ?? 'Local Artisan',
  artisanLocation: p.artisanLocation ?? p.artisan_location ?? 'Harar',
  stock: Number(p.stock ?? 0),
  rating: Number(p.rating ?? 4.5),
  reviews: Number(p.reviews ?? 0),
  isActive: Boolean(p.isActive ?? p.is_active ?? true),
  createdAt: p.createdAt ?? p.created_at ?? new Date().toISOString(),
});

export function ProductProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);

  const hydrateFromMock = () => {
    const formatted = mockProducts.map((p) => normalizeProduct(p as ProductInput));
    setProducts(sortProductsByNewest([...formatted]));
  };

  const refreshProducts = async () => {
    try {
      console.log('Fetching products from API...');
      const data = await api.getProducts();
      console.log('API response:', data);
      
      if (Array.isArray(data) && data.length > 0) {
        console.log('Loading real products from database:', data.length, 'products');
        const formatted = data.map((p) => normalizeProduct(p as ProductInput));
        setProducts(sortProductsByNewest([...formatted]));
        return;
      }
      // Always load mock products if database is empty
      console.log('Database empty, loading mock products');
      hydrateFromMock();
    } catch (error) {
      console.error('Failed to fetch products:', error);
      console.log('Falling back to mock products due to error');
      hydrateFromMock();
    }
  };

  useEffect(() => {
    // Force refresh on mount to ensure we get real products
    refreshProducts();
  }, []);

  const addProduct = async (productData: Partial<Product>) => {
    const newProduct = normalizeProduct({
      ...productData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      isActive: true,
    });
    setProducts(prev => sortProductsByNewest([...prev, newProduct]));
    try {
      const payload = { ...productData };
      if (Array.isArray(payload.images)) {
        payload.images = JSON.stringify(payload.images);
      }
      await api.createProduct(payload);
      await refreshProducts();
    } catch (error) {
      console.error('API error:', error);
    }
  };

  const updateProduct = async (id: string, productData: Partial<Product> | null) => {
    if (productData === null) {
      setProducts(prev => prev.filter(p => p.id !== id));
    } else {
      setProducts(prev =>
        sortProductsByNewest(
          prev.map(p => (p.id === id ? normalizeProduct({ ...p, ...productData, id }) : p))
        )
      );
    }
    try {
      if (productData !== null) {
        const payload = { id, ...productData };
        if (Array.isArray(payload.images)) {
          payload.images = JSON.stringify(payload.images);
        }
        await api.updateProduct(payload);
      }
    } catch (error) {
      console.error('API error:', error);
      await refreshProducts();
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      await api.deleteProduct(id);
    } catch (error) {
      console.error('API error:', error);
    }
    await refreshProducts();
  };

  return (
    <ProductContext.Provider value={{ products, addProduct, updateProduct, deleteProduct, refreshProducts }}>
      {children}
    </ProductContext.Provider>
  );
}

export function useProducts() {
  const context = useContext(ProductContext);
  if (!context) throw new Error('useProducts must be used within ProductProvider');
  return context;
}
