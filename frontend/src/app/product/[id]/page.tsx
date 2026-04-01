import ProductDetailsClient from '../ProductDetailsClient';
import { notFound } from 'next/navigation';

interface ProductByIdPageProps {
  params: {
    id: string;
  };
}

export default function ProductByIdPage({ params }: ProductByIdPageProps) {
  let decodedId = params.id;

  try {
    decodedId = decodeURIComponent(params.id);
  } catch {
    notFound();
  }

  return <ProductDetailsClient productId={decodedId} />;
}
