'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Heart, Package, TrendingUp, LogOut, Home, Trash2, Plus, Minus, Clock, Gavel, Truck, Star, MessageSquare, ShieldCheck, ShieldX, Clock3, Users, Upload, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import MetricCard from '@/components/ui/MetricCard';
import { CategoryPieChart, RevenueLineChart } from '@/charts/Charts';
import { mockOrders, mockChartData } from '@/mock-data/orders';
import { formatCurrency, getStatusColor, formatDate, calculateDiscount } from '@/utils/helpers';
import { useCart } from '@/contexts/CartContext';
import { useProducts } from '@/contexts/ProductContext';
import Toast from '@/components/ui/Toast';

export default function BuyerDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'tracking' | 'reviews' | 'wishlist' | 'auctions' | 'cart' | 'profile'>('overview');
  const router = useRouter();
  const { items, removeFromCart, updateQuantity, clearCart, total, itemCount, addToCart } = useCart();
  const { products } = useProducts();
  const [auctions, setAuctions] = useState<any[]>([]);
  const [bidAmounts, setBidAmounts] = useState<{[key: number]: string}>({});
  const [userName, setUserName] = useState('Buyer User');
  const [analytics, setAnalytics] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [purchasedProducts, setPurchasedProducts] = useState<Array<{ product_id: number; product_name: string }>>([]);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({ product_id: '', rating: 5, comment: '' });
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    bio: '',
    location: '',
    national_id: '',
    national_id_photo: '',
  });
  const [verificationStatus, setVerificationStatus] = useState<'pending' | 'verified' | 'rejected'>('pending');
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warning' } | null>(null);

  const canBuy = profileCompleted && verificationStatus === 'verified';

  const showToast = (message: string, type: 'success' | 'error' | 'warning' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 4000);
  };

  const toStatusLabel = (value?: string) => {
    const normalized = String(value || '').toLowerCase();
    if (!normalized) return 'Unknown';
    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
  };

  const normalizeOrder = (order: any) => ({
    ...order,
    status: String(order?.status || 'pending').toLowerCase(),
    payment_status: String(order?.payment_status || order?.paymentStatus || 'pending').toLowerCase(),
    paymentStatus: String(order?.paymentStatus || order?.payment_status || 'pending').toLowerCase(),
    order_number: order?.order_number,
    items: Array.isArray(order?.items) ? order.items : [],
  });

  const derivePurchasedProducts = (ordersData: any[]) => {
    const map = new Map<number, string>();
    ordersData.forEach((order) => {
      const items = Array.isArray(order?.items) ? order.items : [];
      items.forEach((item: any) => {
        const id = Number(item?.product_id);
        const name = String(item?.product_name || item?.name || 'Product');
        if (id > 0 && !map.has(id)) {
          map.set(id, name);
        }
      });
    });

    return Array.from(map.entries()).map(([product_id, product_name]) => ({ product_id, product_name }));
  };

  const resolveMediaUrl = (value?: string) => {
    if (!value) return '';
    if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')) {
      return value;
    }

    return `http://localhost:8000${value.startsWith('/') ? '' : '/'}${value}`;
  };

  const buyerOrders = mockOrders.filter(o => o.buyerId === 'b1');
  const totalSpent = buyerOrders.reduce((sum, order) => sum + order.total, 0);
  const wishlistItems = [...products]
    .filter((product) => product.isActive)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 4);

  const refreshOrders = async () => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (currentUser.id) {
      try {
        const res = await fetch(`http://localhost:8000/api/orders?buyer_id=${currentUser.id}`);
        const data = await res.json();
        const normalizedOrders = Array.isArray(data) ? data.map(normalizeOrder) : [];
        setOrders(normalizedOrders);
        setPurchasedProducts(derivePurchasedProducts(normalizedOrders));
      } catch (error) {
        console.error('Failed to refresh orders:', error);
      }
    }
  };

  useEffect(() => {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    if (currentUser.name) setUserName(currentUser.name);
    if (currentUser.id) {
      fetch(`http://localhost:8000/api/analytics?user_id=${currentUser.id}&role=buyer`)
        .then(res => res.json())
        .then(data => setAnalytics(data))
        .catch(() => {});
      
      refreshOrders();
      
      fetch(`http://localhost:8000/api/reviews?buyer_id=${currentUser.id}`)
        .then(res => res.json())
        .then(data => setReviews(data || []))
        .catch(() => {});

      fetch(`http://localhost:8000/api/profile?user_id=${currentUser.id}`)
        .then(res => res.json())
        .then(data => {
          const profilePayload = data?.profile || data?.data || null;
          if (data.success && profilePayload) {
            setProfile({
              name: profilePayload.name || '',
              email: profilePayload.email || '',
              phone: profilePayload.phone || '',
              bio: profilePayload.bio || '',
              location: profilePayload.location || '',
              national_id: profilePayload.national_id || '',
              national_id_photo: profilePayload.national_id_photo || '',
            });
            setVerificationStatus(data.verification_status || profilePayload.verification_status || 'pending');
            setProfileCompleted(Boolean(data.profile_completed ?? profilePayload.profile_completed));
          }
        })
        .catch(() => {})
        .finally(() => setProfileLoaded(true));
    } else {
      setProfileLoaded(true);
    }

    // Listen for order completion events
    const handleOrderCompleted = () => {
      refreshOrders();
      showToast('Order completed successfully!', 'success');
    };

    window.addEventListener('orderCompleted', handleOrderCompleted);
    window.addEventListener('storage', (e) => {
      if (e.key === 'orderCompleted') {
        handleOrderCompleted();
      }
    });

    return () => {
      window.removeEventListener('orderCompleted', handleOrderCompleted);
      window.removeEventListener('storage', handleOrderCompleted);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'auctions') {
      fetch('http://localhost:8000/api/auctions?approved=1')
        .then(res => res.json())
        .then(data => setAuctions(data || []))
        .catch(() => setAuctions([]));
    }
  }, [activeTab]);

  const placeBid = async (auctionId: number) => {
    if (!canBuy) {
      showToast('Complete your profile and wait for admin verification before placing bids.', 'warning');
      return;
    }

    const amount = parseFloat(bidAmounts[auctionId]);
    if (!amount) return;

    const res = await fetch('http://localhost:8000/api/auctions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'bid', auction_id: auctionId, bidder_id: 1, bidder_name: userName, amount })
    });
    const data = await res.json();
    if (data.success) {
      showToast('Bid placed successfully!', 'success');
      setBidAmounts(prev => ({ ...prev, [auctionId]: '' }));
      fetch('http://localhost:8000/api/auctions?approved=1')
        .then(res => res.json())
        .then(data => setAuctions(data || []))
        .catch(() => {});
    } else {
      showToast(data.error || 'Failed to place bid', 'error');
    }
  };

  const getTimeRemaining = (endDate: string) => {
    const end = new Date(endDate).getTime();
    const now = new Date().getTime();
    const diff = end - now;
    if (diff <= 0) return 'Ended';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="min-h-screen bg-harar-cream">
      <div className="fixed left-0 top-0 h-full w-64 dashboard-sidebar z-50">
        <div className="p-6">
          <h2 className="text-2xl font-bold text-harar-brown mb-2">Buyer Portal</h2>
          <p className="text-sm text-harar-brown/60">{userName}</p>
        </div>
        
        <nav className="px-4">
          {[
            { id: 'overview', label: 'Dashboard', icon: Home },
            { id: 'products', label: 'Products', icon: Package },
            { id: 'orders', label: 'My Orders', icon: ShoppingCart },
            { id: 'tracking', label: 'Track Orders', icon: Truck },
            { id: 'reviews', label: 'Reviews', icon: Star },
            { id: 'profile', label: 'Profile', icon: Users },
            { id: 'wishlist', label: 'Wishlist', icon: Heart },
            { id: 'auctions', label: 'Auctions', icon: TrendingUp },
            { id: 'cart', label: 'Cart', icon: Package, badge: itemCount },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`dashboard-nav-item-compact relative ${activeTab === item.id ? 'dashboard-nav-item-active' : ''}`}
            >
              <item.icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
              {'badge' in item && item.badge > 0 && (
                <span className="absolute right-2 bg-harar-rust text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-4 right-4">
          <Link href="/marketplace" className="dashboard-sidebar-link mb-2">
            <Package className="h-5 w-5" />
            Browse Products
          </Link>
          <Link href="/" className="dashboard-sidebar-link">
            <LogOut className="h-5 w-5" />
            Logout
          </Link>
        </div>
      </div>

      <div className="ml-64 p-8">
        <div className="max-w-7xl mx-auto">
          {profileLoaded && (
            <div className="mb-6 card">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-harar-brown">Buyer Verification Status</h3>
                  <p className="text-sm text-harar-brown/70">
                    You need a completed profile and admin verification to place orders and bids.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${verificationStatus === 'verified' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : verificationStatus === 'rejected' ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-amber-100 text-amber-700 border border-amber-200'}`}>
                    {verificationStatus === 'verified' ? <ShieldCheck className="h-3.5 w-3.5" /> : verificationStatus === 'rejected' ? <ShieldX className="h-3.5 w-3.5" /> : <Clock3 className="h-3.5 w-3.5" />}
                    {verificationStatus.charAt(0).toUpperCase() + verificationStatus.slice(1)}
                  </span>
                  <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${profileCompleted ? 'bg-sky-100 text-sky-700 border border-sky-200' : 'bg-gray-100 text-gray-700 border border-gray-200'}`}>
                    {profileCompleted ? 'Profile Completed' : 'Profile Incomplete'}
                  </span>
                  {!canBuy && (
                    <button
                      onClick={() => setActiveTab('profile')}
                      className="px-4 py-2 rounded-lg text-sm font-semibold bg-harar-accent text-white hover:bg-harar-accent-dark transition"
                    >
                      Update Profile
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'overview' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Dashboard Overview</h1>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <MetricCard title="Total Spent" value={formatCurrency(analytics?.totalSpent || 0)} icon={ShoppingCart} trend={15.3} />
                <MetricCard title="Orders" value={analytics?.totalOrders || 0} icon={Package} trend={8.2} />
                <MetricCard title="Wishlist" value={analytics?.wishlistCount || 0} icon={Heart} trend={5.1} />
                <MetricCard title="Reviews" value={analytics?.reviewCount || 0} icon={Star} trend={12.5} />
              </div>

              {/* Available Products Section */}
              <div className="mb-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-harar-brown">Available Products</h2>
                  <Link href="/marketplace" className="btn-secondary">View All Products</Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {products
                    .filter((product) => product.isActive)
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .slice(0, 6)
                    .map((product, index) => (
                      <motion.div
                        key={product.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                        className="group card cursor-pointer"
                      >
                        <div className="relative overflow-hidden rounded-xl mb-4">
                          <img
                            src={product.images?.[0]}
                            alt={product.name}
                            className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
                            loading="lazy"
                          />
                          <span className="absolute top-4 right-4 bg-harar-accent text-white px-3 py-1 rounded-full text-xs font-semibold">
                            {product.category}
                          </span>
                          <button 
                            className="absolute top-4 left-4 bg-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => {
                              e.preventDefault();
                              const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                              if (!currentUser.id) {
                                showToast('Please login to add items to wishlist', 'error');
                                return;
                              }
                              
                              // Simple wishlist toggle - in a real app, this would save to backend
                              const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
                              const isInWishlist = wishlist.includes(product.id);
                              
                              if (isInWishlist) {
                                const newWishlist = wishlist.filter((id: string) => id !== product.id);
                                localStorage.setItem('wishlist', JSON.stringify(newWishlist));
                                showToast(`${product.name} removed from wishlist`, 'success');
                              } else {
                                wishlist.push(product.id);
                                localStorage.setItem('wishlist', JSON.stringify(wishlist));
                                showToast(`${product.name} added to wishlist!`, 'success');
                              }
                            }}
                          >
                            <Heart className="h-5 w-5 text-harar-gold" />
                          </button>
                        </div>

                        <h3 className="text-lg font-semibold text-harar-brown mb-2">{product.name}</h3>

                        <p className="text-harar-brown/70 text-sm mb-3 line-clamp-2">
                          {product.description}
                        </p>
                        
                        <div className="flex items-center gap-2 mb-3">
                          <Package className="h-4 w-4 text-harar-clay" />
                          <span className="text-sm text-harar-brown/70">{product.artisanName} - {product.artisanLocation}</span>
                        </div>

                        <div className="flex items-center gap-1 mb-3">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${
                                i < Math.floor(product.rating)
                                  ? 'fill-harar-gold text-harar-gold'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                          <span className="text-sm text-harar-brown/70 ml-2">({product.reviews} reviews)</span>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xl font-bold text-harar-accent">
                              {formatCurrency(product.price)}
                            </span>
                            {product.discount && product.discount > 0 && (
                              <span className="ml-2 text-sm text-gray-500 line-through">
                                {formatCurrency(product.price * (1 + product.discount / 100))}
                              </span>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <button 
                              className="btn-primary py-2 px-3 text-sm"
                              onClick={(e) => {
                                e.preventDefault();
                                if (!canBuy) {
                                  showToast('Please complete your profile and get verified before adding items to cart', 'warning');
                                  setActiveTab('profile');
                                  return;
                                }
                                
                                const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                                if (!currentUser.id) {
                                  showToast('Please login to add items to cart', 'error');
                                  return;
                                }
                                
                                addToCart({
                                  id: product.id,
                                  name: product.name,
                                  price: product.price,
                                  images: product.images,
                                  artisanId: product.artisanId,
                                  artisanName: product.artisanName,
                                  category: product.category,
                                  stock: product.stock
                                });
                                showToast(`${product.name} added to cart!`, 'success');
                              }}
                            >
                              Add to Cart
                            </button>
                            <Link href={`/product/${encodeURIComponent(product.id)}`} className="btn-secondary py-2 px-3 text-sm">
                              View
                            </Link>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                </div>
                {products.filter((product) => product.isActive).length === 0 && (
                  <div className="card text-center py-12">
                    <Package className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-harar-brown mb-2">No products available</h2>
                    <p className="text-harar-brown/70">Check back later for new artisan products</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'products' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">All Products</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products
                  .filter((product) => product.isActive)
                  .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                  .map((product, index) => (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      className="group card cursor-pointer"
                    >
                      <div className="relative overflow-hidden rounded-xl mb-4">
                        <img
                          src={product.images?.[0]}
                          alt={product.name}
                          className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110"
                          loading="lazy"
                        />
                        <span className="absolute top-4 right-4 bg-harar-accent text-white px-3 py-1 rounded-full text-xs font-semibold">
                          {product.category}
                        </span>
                        <button 
                          className="absolute top-4 left-4 bg-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.preventDefault();
                            const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                            if (!currentUser.id) {
                              showToast('Please login to add items to wishlist', 'error');
                              return;
                            }
                            
                            const wishlist = JSON.parse(localStorage.getItem('wishlist') || '[]');
                            const isInWishlist = wishlist.includes(product.id);
                            
                            if (isInWishlist) {
                              const newWishlist = wishlist.filter((id: string) => id !== product.id);
                              localStorage.setItem('wishlist', JSON.stringify(newWishlist));
                              showToast(`${product.name} removed from wishlist`, 'success');
                            } else {
                              wishlist.push(product.id);
                              localStorage.setItem('wishlist', JSON.stringify(wishlist));
                              showToast(`${product.name} added to wishlist!`, 'success');
                            }
                          }}
                        >
                          <Heart className="h-5 w-5 text-harar-gold" />
                        </button>
                      </div>

                      <h3 className="text-lg font-semibold text-harar-brown mb-2">{product.name}</h3>

                      <p className="text-harar-brown/70 text-sm mb-3 line-clamp-2">
                        {product.description}
                      </p>
                      
                      <div className="flex items-center gap-2 mb-3">
                        <Package className="h-4 w-4 text-harar-clay" />
                        <span className="text-sm text-harar-brown/70">{product.artisanName} - {product.artisanLocation}</span>
                      </div>

                      <div className="flex items-center gap-1 mb-3">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${
                              i < Math.floor(product.rating)
                                ? 'fill-harar-gold text-harar-gold'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                        <span className="text-sm text-harar-brown/70 ml-2">({product.reviews} reviews)</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xl font-bold text-harar-accent">
                            {formatCurrency(product.price)}
                          </span>
                          {product.discount && product.discount > 0 && (
                            <span className="ml-2 text-sm text-gray-500 line-through">
                              {formatCurrency(product.price * (1 + product.discount / 100))}
                            </span>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button 
                            className="btn-primary py-2 px-3 text-sm"
                            onClick={(e) => {
                              e.preventDefault();
                              if (!canBuy) {
                                showToast('Please complete your profile and get verified before adding items to cart', 'warning');
                                setActiveTab('profile');
                                return;
                              }
                              
                              const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                              if (!currentUser.id) {
                                showToast('Please login to add items to cart', 'error');
                                return;
                              }
                              
                              addToCart({
                                id: product.id,
                                name: product.name,
                                price: product.price,
                                images: product.images,
                                artisanId: product.artisanId,
                                artisanName: product.artisanName,
                                category: product.category,
                                stock: product.stock
                              });
                              showToast(`${product.name} added to cart!`, 'success');
                            }}
                          >
                            Add to Cart
                          </button>
                          <Link href={`/product/${encodeURIComponent(product.id)}`} className="btn-secondary py-2 px-3 text-sm">
                            View
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  ))}
              </div>
              {products.filter((product) => product.isActive).length === 0 && (
                <div className="card text-center py-12">
                  <Package className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-harar-brown mb-2">No products available</h2>
                  <p className="text-harar-brown/70">Check back later for new artisan products</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'orders' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-harar-brown">My Orders</h1>
                <button 
                  onClick={refreshOrders}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Package className="h-4 w-4" />
                  Refresh Orders
                </button>
              </div>
              {orders.length === 0 ? (
                <div className="card text-center py-12">
                  <ShoppingCart className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-harar-brown mb-2">No orders yet</h2>
                  <p className="text-harar-brown/70 mb-6">Start shopping to place your first order</p>
                  <Link href="/marketplace" className="btn-primary">Browse Products</Link>
                </div>
              ) : (
                <div className="card">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="dashboard-table-head">
                          <th className="text-left py-4 px-4 text-harar-brown font-semibold">Order ID</th>
                          <th className="text-left py-4 px-4 text-harar-brown font-semibold">Date</th>
                          <th className="text-left py-4 px-4 text-harar-brown font-semibold">Total</th>
                          <th className="text-left py-4 px-4 text-harar-brown font-semibold">Payment</th>
                          <th className="text-left py-4 px-4 text-harar-brown font-semibold">Status</th>
                          <th className="text-left py-4 px-4 text-harar-brown font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((order) => (
                          <tr key={order.id} className="dashboard-table-row">
                            <td className="py-4 px-4 font-medium text-harar-brown">{order.order_number || order.id}</td>
                            <td className="py-4 px-4 text-harar-brown/70">{formatDate(order.created_at)}</td>
                            <td className="py-4 px-4 text-harar-brown font-semibold">{formatCurrency(order.total)}</td>
                            <td className="py-4 px-4">
                              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                order.payment_status === 'paid' 
                                  ? 'bg-green-100 text-green-700' 
                                  : order.payment_status === 'failed'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-yellow-100 text-yellow-700'
                              }`}>
                                {toStatusLabel(order.payment_status)}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.status)}`}>
                                {toStatusLabel(order.status)}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <button 
                                onClick={() => setSelectedOrder(order)}
                                className="btn-secondary py-1 px-3 text-sm"
                              >
                                View Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  {/* Order Details Modal */}
                  {selectedOrder && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6">
                          <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-harar-brown">Order Details</h2>
                            <button 
                              onClick={() => setSelectedOrder(null)}
                              className="text-gray-500 hover:text-gray-700"
                            >
                              <X className="h-6 w-6" />
                            </button>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4 mb-6">
                            <div>
                              <p className="text-sm text-gray-600">Order Number</p>
                              <p className="font-semibold">{selectedOrder.order_number || selectedOrder.id}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Order Date</p>
                              <p className="font-semibold">{formatDate(selectedOrder.created_at)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Total Amount</p>
                              <p className="font-semibold text-harar-gold">{formatCurrency(selectedOrder.total)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Payment Method</p>
                              <p className="font-semibold capitalize">{selectedOrder.payment_method}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Payment Status</p>
                              <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
                                selectedOrder.payment_status === 'paid' 
                                  ? 'bg-green-100 text-green-700' 
                                  : selectedOrder.payment_status === 'failed'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-yellow-100 text-yellow-700'
                              }`}>
                                {toStatusLabel(selectedOrder.payment_status)}
                              </span>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Order Status</p>
                              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(selectedOrder.status)}`}>
                                {toStatusLabel(selectedOrder.status)}
                              </span>
                            </div>
                          </div>
                          
                          {selectedOrder.delivery_address && (
                            <div className="mb-6">
                              <p className="text-sm text-gray-600 mb-2">Delivery Address</p>
                              <p className="font-semibold">{selectedOrder.delivery_address}</p>
                            </div>
                          )}
                          
                          <div>
                            <p className="text-sm text-gray-600 mb-3">Order Items</p>
                            <div className="space-y-3">
                              {selectedOrder.items?.map((item: any, index: number) => (
                                <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                  <div>
                                    <p className="font-semibold">{item.product_name}</p>
                                    <p className="text-sm text-gray-600">Quantity: {item.quantity} × {formatCurrency(item.price)}</p>
                                  </div>
                                  <p className="font-semibold">{formatCurrency(item.price * item.quantity)}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'tracking' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Track Orders</h1>
              {orders.length === 0 ? (
                <div className="card text-center py-12">
                  <Truck className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-harar-brown mb-2">No orders to track</h2>
                  <p className="text-harar-brown/70">Your orders will appear here</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order.id} className="card">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="font-semibold text-harar-brown">Order #{order.order_number || order.id}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(order.status)}`}>{toStatusLabel(order.status)}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex-1 h-2 bg-harar-accent/20 rounded-full overflow-hidden">
                          <div className="h-full bg-harar-accent" style={{width: order.status === 'delivered' ? '100%' : order.status === 'shipped' ? '66%' : order.status === 'processing' ? '33%' : '0%'}}></div>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-4 mt-4 text-center text-sm">
                        <div><p className="text-harar-brown/70">Pending</p></div>
                        <div><p className="text-harar-brown/70">Processing</p></div>
                        <div><p className="text-harar-brown/70">Shipped</p></div>
                        <div><p className="text-harar-brown/70">Delivered</p></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'reviews' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="flex items-center justify-between mb-8">
                <h1 className="text-3xl font-bold text-harar-brown">My Reviews</h1>
                <button
                  onClick={() => setShowReviewForm((prev) => !prev)}
                  className="btn-primary"
                  disabled={purchasedProducts.length === 0}
                >
                  {showReviewForm ? 'Close Form' : 'Leave a Review'}
                </button>
              </div>

              {showReviewForm && (
                <div className="card mb-6">
                  <h3 className="text-xl font-semibold text-harar-brown mb-4">Submit Review</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <select
                      value={reviewData.product_id}
                      onChange={(e) => setReviewData({ ...reviewData, product_id: e.target.value })}
                      className="input-field"
                    >
                      <option value="">Select purchased product</option>
                      {purchasedProducts.map((product) => (
                        <option key={product.product_id} value={String(product.product_id)}>{product.product_name}</option>
                      ))}
                    </select>

                    <select
                      value={reviewData.rating}
                      onChange={(e) => setReviewData({ ...reviewData, rating: Number(e.target.value) })}
                      className="input-field"
                    >
                      {[5, 4, 3, 2, 1].map((rating) => (
                        <option key={rating} value={rating}>{rating} Star{rating > 1 ? 's' : ''}</option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    value={reviewData.comment}
                    onChange={(e) => setReviewData({ ...reviewData, comment: e.target.value })}
                    rows={4}
                    placeholder="Share your experience with this product"
                    className="input-field resize-none mb-4"
                  />

                  <button
                    onClick={async () => {
                      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                      if (!reviewData.product_id) {
                        showToast('Please select a purchased product.', 'warning');
                        return;
                      }

                      try {
                        const res = await fetch('http://localhost:8000/api/reviews', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            buyer_id: currentUser.id,
                            product_id: Number(reviewData.product_id),
                            rating: reviewData.rating,
                            comment: reviewData.comment,
                          }),
                        });
                        const data = await res.json();

                        if (data.success) {
                          showToast('Review submitted successfully.', 'success');
                          setReviewData({ product_id: '', rating: 5, comment: '' });
                          fetch(`http://localhost:8000/api/reviews?buyer_id=${currentUser.id}`)
                            .then((resp) => resp.json())
                            .then((reviewList) => setReviews(reviewList || []))
                            .catch(() => {});
                        } else {
                          showToast(data.message || 'Failed to submit review.', 'error');
                        }
                      } catch (error) {
                        showToast('Error submitting review.', 'error');
                      }
                    }}
                    className="btn-primary"
                  >
                    Submit Review
                  </button>
                </div>
              )}

              {reviews.length === 0 ? (
                <div className="card text-center py-12">
                  <MessageSquare className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-harar-brown mb-2">No reviews yet</h2>
                  <p className="text-harar-brown/70">Share your feedback on products you've purchased</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <div key={review.id} className="card">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-harar-brown">{review.product_name}</h3>
                        <div className="flex gap-1">{[...Array(5)].map((_, i) => <Star key={i} className={`h-4 w-4 ${i < review.rating ? 'fill-harar-accent text-harar-accent' : 'text-gray-300'}`} />)}</div>
                      </div>
                      <p className="text-harar-brown/70">{review.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Buyer Profile</h1>

              <div className="card max-w-2xl">
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-semibold text-harar-brown mb-2">Full Name</label>
                    <p className="text-lg text-harar-brown">{profile.name || 'Not provided'}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-harar-brown mb-2">Email</label>
                    <p className="text-lg text-harar-brown">{profile.email || 'Not provided'}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-harar-brown mb-2">Phone</label>
                    <p className="text-lg text-harar-brown">{profile.phone || 'Not provided'}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-harar-brown mb-2">Location</label>
                    <p className="text-lg text-harar-brown">{profile.location || 'Not provided'}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-harar-brown mb-2">Bio</label>
                    <p className="text-lg text-harar-brown">{profile.bio || 'Not provided'}</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-harar-brown mb-2">National ID Number</label>
                    <p className="text-lg text-harar-brown">{profile.national_id || 'Not provided'}</p>
                  </div>

                  {profile.national_id_photo && (
                    <div>
                      <label className="block text-sm font-semibold text-harar-brown mb-2">National ID Photo</label>
                      <img src={resolveMediaUrl(profile.national_id_photo)} alt="National ID" className="w-full max-w-md rounded-lg" />
                    </div>
                  )}

                  <button onClick={() => setShowEditProfileModal(true)} className="btn-primary w-full">
                    Update Profile
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'wishlist' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Wishlist</h1>
              {wishlistItems.length === 0 ? (
                <div className="card text-center py-12">
                  <Heart className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-harar-brown mb-2">Wishlist is empty</h2>
                  <p className="text-harar-brown/70 mb-6">Add products to your wishlist</p>
                  <Link href="/marketplace" className="btn-primary">Browse Products</Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {wishlistItems.map((product) => (
                    <div key={product.id} className="card group cursor-pointer">
                      <div className="relative overflow-hidden rounded-xl mb-4">
                        <img src={product.images[0]} alt={product.name} className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-110" />
                      </div>
                      <h3 className="font-semibold text-harar-brown mb-2">{product.name}</h3>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-harar-accent">{formatCurrency(product.price)}</span>
                        <button className="btn-primary py-2 px-4 text-sm">Add to Cart</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'auctions' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Live Auctions</h1>
              {auctions.length === 0 ? (
                <div className="card text-center py-12">
                  <Gavel className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-harar-brown mb-2">No active auctions</h2>
                  <p className="text-harar-brown/70">Check back later for new auctions</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {auctions.map((auction) => (
                    <div key={auction.id} className="card">
                      <img src={auction.product_image} alt={auction.product_name} className="w-full h-48 object-cover rounded-lg mb-4" />
                      <h3 className="font-semibold text-harar-brown mb-2">{auction.product_name}</h3>
                      <div className="space-y-2 mb-4">
                        <div className="flex justify-between text-sm">
                          <span className="text-harar-brown/70">Current Bid:</span>
                          <span className="font-bold text-harar-accent">{formatCurrency(auction.current_bid)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-harar-brown/70">Time Left:</span>
                          <span className="font-bold text-harar-rust">{getTimeRemaining(auction.end_date)}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <input type="number" placeholder="Bid amount" value={bidAmounts[auction.id] || ''} onChange={(e) => setBidAmounts(prev => ({...prev, [auction.id]: e.target.value}))} className="input-field flex-1 text-sm" />
                        <button onClick={() => placeBid(auction.id)} className="btn-primary px-4 text-sm">Bid</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'cart' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-harar-brown">Shopping Cart ({itemCount})</h1>
                {items.length > 0 && (
                  <button onClick={clearCart} className="text-red-600 hover:text-red-700 text-sm font-semibold">Clear All</button>
                )}
              </div>

              {items.length === 0 ? (
                <div className="card text-center py-12">
                  <Package className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
                  <h2 className="text-2xl font-bold text-harar-brown mb-2">Your cart is empty</h2>
                  <p className="text-harar-brown/70 mb-6">Add some products to get started</p>
                  <Link href="/marketplace" className="btn-primary">Browse Products</Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-4">
                    {items.map((item) => {
                      const price = item.discount ? calculateDiscount(item.price, item.discount) : item.price;
                      return (
                        <div key={item.id} className="card">
                          <div className="flex gap-4">
                            <img src={item.images[0]} alt={item.name} className="w-24 h-24 object-cover rounded-lg" />
                            <div className="flex-1">
                              <h3 className="font-semibold text-harar-brown mb-1">{item.name}</h3>
                              <p className="text-sm text-harar-brown/70 mb-2">{item.artisanName}</p>
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                  <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 rounded bg-harar-accent/10 hover:bg-harar-accent hover:text-white transition">
                                    <Minus className="h-4 w-4" />
                                  </button>
                                  <span className="w-8 text-center font-semibold">{item.quantity}</span>
                                  <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 rounded bg-harar-accent/10 hover:bg-harar-accent hover:text-white transition">
                                    <Plus className="h-4 w-4" />
                                  </button>
                                </div>
                                <span className="text-lg font-bold text-harar-accent">{formatCurrency(price * item.quantity)}</span>
                              </div>
                            </div>
                            <button onClick={() => removeFromCart(item.id)} className="p-2 hover:bg-red-50 rounded-lg transition h-fit">
                              <Trash2 className="h-5 w-5 text-red-600" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <div className="card sticky top-24">
                      <h2 className="text-xl font-bold text-harar-brown mb-4">Order Summary</h2>
                      <div className="space-y-3 mb-6">
                        <div className="flex justify-between">
                          <span className="text-harar-brown/70">Subtotal</span>
                          <span className="font-semibold text-harar-brown">{formatCurrency(total)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-harar-brown/70">Shipping</span>
                          <span className="font-semibold text-green-600">Free</span>
                        </div>
                        <div className="border-t border-harar-accent/20 pt-3 flex justify-between">
                          <span className="text-lg font-bold text-harar-brown">Total</span>
                          <span className="text-2xl font-bold text-harar-accent">{formatCurrency(total)}</span>
                        </div>
                      </div>

                      <button
                        onClick={() => canBuy && router.push('/cart?step=checkout')}
                        disabled={!canBuy}
                        className={`w-full ${canBuy ? 'btn-primary' : 'px-6 py-3 rounded-lg font-semibold bg-gray-300 text-gray-600 cursor-not-allowed'}`}
                      >
                        {canBuy ? 'Proceed to Checkout' : 'Verification Required'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditProfileModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditProfileModal(false)}
              className="fixed inset-0 bg-black/50 z-50 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="dashboard-modal-header">
                  <h2 className="text-2xl font-bold text-harar-brown">Update Profile</h2>
                  <button onClick={() => setShowEditProfileModal(false)} className="dashboard-icon-btn">
                    <X className="h-6 w-6 text-harar-brown" />
                  </button>
                </div>

                <div className="p-6">
                  <form className="space-y-6">
                    <div>
                      <label className="block text-sm font-semibold text-harar-brown mb-2">Full Name</label>
                      <input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input-field" />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-harar-brown mb-2">Email</label>
                      <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="input-field" />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-harar-brown mb-2">Phone</label>
                      <input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="input-field" />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-harar-brown mb-2">Location</label>
                      <input type="text" value={profile.location} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className="input-field" />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-harar-brown mb-2">Bio</label>
                      <textarea value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} rows={4} className="input-field resize-none" />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-harar-brown mb-2">National ID Number</label>
                      <input type="text" value={profile.national_id} onChange={(e) => setProfile({ ...profile, national_id: e.target.value })} className="input-field" />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-harar-brown mb-2">National ID Photo</label>
                      <div className="border-2 border-dashed border-harar-accent/35 rounded-xl p-8 text-center">
                        <Upload className="h-12 w-12 text-harar-brown/40 mx-auto mb-4" />
                        <p className="text-harar-brown/70 mb-2">Upload your National ID photo</p>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                setProfile({ ...profile, national_id_photo: reader.result as string });
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="hidden"
                          id="buyer-id-upload-modal"
                        />
                        <label htmlFor="buyer-id-upload-modal" className="btn-secondary mt-4 inline-block cursor-pointer">
                          Choose File
                        </label>
                      </div>
                      {profile.national_id_photo && (
                        <div className="mt-4">
                          <img src={resolveMediaUrl(profile.national_id_photo)} alt="National ID" className="w-full max-w-md rounded-lg" />
                        </div>
                      )}
                    </div>

                    <div className="flex gap-4 pt-4">
                      <button type="button" onClick={() => setShowEditProfileModal(false)} className="flex-1 dashboard-outline-btn">
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
                          const userId = currentUser.id ?? currentUser.user_id ?? currentUser.user?.id;
                          if (!userId) {
                            showToast('Please log in again so we can update your profile.', 'error');
                            return;
                          }
                          try {
                            const res = await fetch('http://localhost:8000/api/profile', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ ...profile, user_id: userId }),
                            });
                            const data = await res.json();
                            if (data.success) {
                              setVerificationStatus(data.verification_status || 'pending');
                              setProfileCompleted(Boolean(data.profile_completed));
                              setShowEditProfileModal(false);
                              showToast('Profile updated successfully.', 'success');
                            } else {
                              showToast('Failed to update profile.', 'error');
                            }
                          } catch (error) {
                            showToast('Error updating profile.', 'error');
                          }
                        }}
                        className="flex-1 btn-primary"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
