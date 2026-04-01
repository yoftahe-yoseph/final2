'use client';

import { useSearchParams } from 'next/navigation';
import ProductDetailsClient from './ProductDetailsClient';

export default function ProductPage() {
  const searchParams = useSearchParams();
  const productId = searchParams.get('id') ?? undefined;

  return <ProductDetailsClient productId={productId} />;
}
