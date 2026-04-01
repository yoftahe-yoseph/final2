import Link from 'next/link';

export default function ProductByIdNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="card max-w-xl text-center">
        <h1 className="text-3xl font-bold text-harar-brown mb-3">Product Not Found</h1>
        <p className="text-harar-brown/70 mb-6">
          The product link is invalid or the item is no longer available.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href="/marketplace" className="btn-primary">Browse Marketplace</Link>
          <Link href="/" className="btn-secondary">Back Home</Link>
        </div>
      </div>
    </div>
  );
}
