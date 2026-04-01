'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, ShoppingBag, DollarSign, TrendingUp, CheckCircle2, XCircle, Clock, LogOut, Home, Eye, ShieldCheck, ShieldX, UserCheck } from 'lucide-react';
import Link from 'next/link';
import MetricCard from '@/components/ui/MetricCard';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type VerificationStatus = 'pending' | 'verified' | 'rejected';

interface ManagedUser {
  id: number;
  name: string;
  email: string;
  role: 'buyer' | 'artisan' | 'admin';
  is_active: boolean;
  is_verified: boolean;
  verification_status: VerificationStatus;
  profile_completed?: boolean;
  phone?: string;
  location?: string;
  skills?: string;
  bio?: string;
  national_id?: string;
  national_id_photo?: string;
  created_at?: string;
}

interface DashboardSummary {
  totalUsers: number;
  totalArtisans: number;
  totalBuyers: number;
  pending: number;
  verified: number;
  rejected: number;
}

const statusPillStyles: Record<VerificationStatus, string> = {
  pending: 'bg-amber-100 text-amber-700 border border-amber-200',
  verified: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  rejected: 'bg-rose-100 text-rose-700 border border-rose-200',
};

const chartColors = {
  pending: '#f59e0b',
  verified: '#16a34a',
  rejected: '#ef4444',
};

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'artisans' | 'buyers' | 'products' | 'auctions' | 'disputes'>('overview');
  const [allArtisans, setAllArtisans] = useState<ManagedUser[]>([]);
  const [allBuyers, setAllBuyers] = useState<ManagedUser[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [pendingAuctions, setPendingAuctions] = useState<any[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>({
    totalUsers: 0,
    totalArtisans: 0,
    totalBuyers: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
  });
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [loading, setLoading] = useState(false);

  const statusChartData = useMemo(
    () => [
      { name: 'Pending', value: summary.pending, color: chartColors.pending },
      { name: 'Verified', value: summary.verified, color: chartColors.verified },
      { name: 'Rejected', value: summary.rejected, color: chartColors.rejected },
    ],
    [summary]
  );

  const platformChartData = useMemo(
    () => [
      { name: 'Artisans', count: summary.totalArtisans },
      { name: 'Buyers', count: summary.totalBuyers },
      { name: 'Products', count: allProducts.length },
      { name: 'Pending Auctions', count: pendingAuctions.length },
    ],
    [summary, allProducts.length, pendingAuctions.length]
  );

  const fetchJson = async (url: string, options?: RequestInit) => {
    const res = await fetch(url, options);
    if (!res.ok) {
      throw new Error(`Request failed: ${res.status}`);
    }
    return res.json();
  };

  const refreshOverview = async () => {
    setLoading(true);
    try {
      const [artisans, buyers, products, auctions, verificationSummary] = await Promise.all([
        fetchJson('http://localhost:8000/api/auth/artisans'),
        fetchJson('http://localhost:8000/api/auth/buyers'),
        fetchJson('http://localhost:8000/api/products'),
        fetchJson('http://localhost:8000/api/auctions?pending=1'),
        fetchJson('http://localhost:8000/api/auth/verification-summary'),
      ]);

      setAllArtisans(Array.isArray(artisans) ? artisans : []);
      setAllBuyers(Array.isArray(buyers) ? buyers : []);
      setAllProducts(Array.isArray(products) ? products : []);
      setPendingAuctions(Array.isArray(auctions) ? auctions : []);
      setSummary(verificationSummary);
    } catch (error) {
      console.error('Failed to load admin dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshOverview();
  }, []);

  useEffect(() => {
    if (activeTab === 'overview') {
      return;
    }

    if (activeTab === 'artisans' || activeTab === 'buyers' || activeTab === 'products' || activeTab === 'auctions') {
      refreshOverview();
    }
  }, [activeTab]);

  const updateVerificationStatus = async (userId: number, status: VerificationStatus) => {
    try {
      const data = await fetchJson('http://localhost:8000/api/auth/verification-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, status }),
      });

      if (data.success) {
        await refreshOverview();
      }
    } catch (error) {
      console.error('Failed to update verification status:', error);
    }
  };

  const toggleUserStatus = async (userId: number) => {
    try {
      const data = await fetchJson('http://localhost:8000/api/auth/toggle-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      });

      if (data.success) {
        await refreshOverview();
      }
    } catch (error) {
      console.error('Failed to update user status:', error);
    }
  };

  const deleteProduct = async (id: number) => {
    if (!confirm('Delete this product?')) return;

    try {
      const data = await fetchJson(`http://localhost:8000/api/products/${id}`, { method: 'DELETE' });
      if (data.success) {
        await refreshOverview();
      }
    } catch (error) {
      console.error('Failed to delete product:', error);
    }
  };

  const toggleProductStatus = async (product: any) => {
    try {
      const data = await fetchJson(`http://localhost:8000/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !product.is_active }),
      });

      if (data.success) {
        await refreshOverview();
      }
    } catch (error) {
      console.error('Failed to update product status:', error);
    }
  };

  const approveAuction = async (auctionId: number) => {
    const scheduledDate = (document.getElementById(`schedule-${auctionId}`) as HTMLInputElement)?.value;
    if (!scheduledDate) {
      alert('Please select a date and time');
      return;
    }

    try {
      const data = await fetchJson('http://localhost:8000/api/auctions/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auction_id: auctionId, scheduled_date: scheduledDate, end_time: scheduledDate }),
      });

      if (data.success) {
        await refreshOverview();
      }
    } catch (error) {
      console.error('Failed to approve auction:', error);
    }
  };

  const rejectAuction = async (auctionId: number) => {
    if (!confirm('Reject this auction request?')) return;

    try {
      const data = await fetchJson('http://localhost:8000/api/auctions/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auction_id: auctionId }),
      });

      if (data.success) {
        await refreshOverview();
      }
    } catch (error) {
      console.error('Failed to reject auction:', error);
    }
  };

  const renderVerificationPill = (status: VerificationStatus) => (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusPillStyles[status]}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );

  const renderVerificationButtons = (user: ManagedUser) => (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => updateVerificationStatus(user.id, 'verified')}
        disabled={!user.profile_completed}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
          user.profile_completed
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
            : 'bg-gray-200 text-gray-500 cursor-not-allowed'
        }`}
      >
        Verify
      </button>
      <button
        onClick={() => updateVerificationStatus(user.id, 'pending')}
        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition"
      >
        Pending
      </button>
      <button
        onClick={() => updateVerificationStatus(user.id, 'rejected')}
        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition"
      >
        Reject
      </button>
    </div>
  );

  const resolveMediaUrl = (value?: string) => {
    if (!value) return '';
    if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')) {
      return value;
    }

    return `http://localhost:8000${value.startsWith('/') ? '' : '/'}${value}`;
  };

  return (
    <div className="min-h-screen bg-harar-cream">
      <div className="fixed left-0 top-0 h-full w-64 dashboard-sidebar z-50">
        <div className="p-6">
          <h2 className="text-2xl font-bold text-harar-brown mb-2">Admin Portal</h2>
          <p className="text-sm text-harar-brown/60">Admin User</p>
        </div>
        
        <nav className="px-4">
          {[
            { id: 'overview', label: 'Dashboard', icon: Home },
            { id: 'artisans', label: 'Artisans', icon: Users },
            { id: 'buyers', label: 'Buyers', icon: Users },
            { id: 'products', label: 'Products', icon: ShoppingBag },
            { id: 'auctions', label: 'Auction Requests', icon: TrendingUp },
            { id: 'disputes', label: 'Disputes', icon: TrendingUp },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`dashboard-nav-item ${activeTab === item.id ? 'dashboard-nav-item-active' : ''}`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 left-4 right-4">
          <Link href="/" className="dashboard-sidebar-link">
            <LogOut className="h-5 w-5" />
            Logout
          </Link>
        </div>
      </div>

      <div className="ml-64 p-8">
        <div className="max-w-7xl mx-auto">
          {activeTab === 'overview' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Platform Overview</h1>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <MetricCard title="Total Users" value={summary.totalUsers} icon={Users} />
                <MetricCard title="Total Products" value={allProducts.length} icon={ShoppingBag} />
                <MetricCard title="Verified Accounts" value={summary.verified} icon={ShieldCheck} />
                <MetricCard title="Pending Reviews" value={summary.pending} icon={Clock} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="card">
                  <h3 className="text-xl font-semibold text-harar-brown mb-4">Verification Status</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={statusChartData} dataKey="value" nameKey="name" outerRadius={95} label>
                        {statusChartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="card">
                  <h3 className="text-xl font-semibold text-harar-brown mb-4">Platform Distribution</h3>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={platformChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#d4af37" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'artisans' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Artisan Management</h1>
              {loading ? (
                <div className="card text-center py-12"><p>Loading...</p></div>
              ) : (
                <div className="card overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="dashboard-table-head">
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Name</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Email</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Profile</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Status</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Verification</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allArtisans.map((artisan) => (
                        <tr key={artisan.id} className="dashboard-table-row">
                          <td className="py-4 px-4">{artisan.name}</td>
                          <td className="py-4 px-4">{artisan.email}</td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${artisan.profile_completed ? 'bg-sky-100 text-sky-700 border border-sky-200' : 'bg-gray-100 text-gray-700 border border-gray-200'}`}>
                              {artisan.profile_completed ? 'Completed' : 'Incomplete'}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs ${artisan.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {artisan.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-4 px-4">{renderVerificationPill(artisan.verification_status || (artisan.is_verified ? 'verified' : 'pending'))}</td>
                          <td className="py-4 px-4 space-y-2">
                            {renderVerificationButtons(artisan)}
                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() => setSelectedUser(artisan)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-700 hover:bg-slate-800 text-white transition inline-flex items-center gap-1"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Details
                              </button>
                              <button onClick={() => toggleUserStatus(artisan.id)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition ${artisan.is_active ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}>
                              {artisan.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'buyers' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Buyer Management</h1>
              {loading ? (
                <div className="card text-center py-12"><p>Loading...</p></div>
              ) : (
                <div className="card overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="dashboard-table-head">
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Name</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Email</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Profile</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Status</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Verification</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allBuyers.map((buyer) => (
                        <tr key={buyer.id} className="dashboard-table-row">
                          <td className="py-4 px-4">{buyer.name}</td>
                          <td className="py-4 px-4">{buyer.email}</td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${buyer.profile_completed ? 'bg-sky-100 text-sky-700 border border-sky-200' : 'bg-gray-100 text-gray-700 border border-gray-200'}`}>
                              {buyer.profile_completed ? 'Completed' : 'Incomplete'}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs ${buyer.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {buyer.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-4 px-4">{renderVerificationPill(buyer.verification_status || (buyer.is_verified ? 'verified' : 'pending'))}</td>
                          <td className="py-4 px-4 space-y-2">
                            {renderVerificationButtons(buyer)}
                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() => setSelectedUser(buyer)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-700 hover:bg-slate-800 text-white transition inline-flex items-center gap-1"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                View Details
                              </button>
                              <button onClick={() => toggleUserStatus(buyer.id)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition ${buyer.is_active ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}>
                                {buyer.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'products' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Product Management</h1>
              {loading ? (
                <div className="card text-center py-12"><p>Loading...</p></div>
              ) : (
                <div className="card overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="dashboard-table-head">
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Product</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Artisan</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Price</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Status</th>
                        <th className="text-left py-4 px-4 text-harar-brown font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allProducts.map((product) => (
                        <tr key={product.id} className="dashboard-table-row">
                          <td className="py-4 px-4">{product.name}</td>
                          <td className="py-4 px-4">{product.artisan_name}</td>
                          <td className="py-4 px-4">{product.price} ETB</td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs ${product.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {product.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="py-4 px-4 flex gap-2">
                            <button onClick={() => toggleProductStatus(product)} className={`px-3 py-1 rounded text-sm text-white ${product.is_active ? 'bg-harar-accent' : 'bg-green-500'}`}>
                              {product.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                            <button onClick={() => deleteProduct(product.id)} className="px-3 py-1 bg-red-500 text-white rounded text-sm">Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'auctions' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Auction Requests</h1>
              {loading ? (
                <div className="card text-center py-12"><p>Loading...</p></div>
              ) : pendingAuctions.length === 0 ? (
                <div className="card text-center py-12"><p>No pending auctions</p></div>
              ) : (
                <div className="space-y-4">
                  {pendingAuctions.map((auction) => (
                    <div key={auction.id} className="card p-4">
                      <h3 className="font-bold text-harar-brown mb-2">{auction.product_name}</h3>
                      <p className="text-sm text-harar-brown/70 mb-4">By: {auction.artisan_name}</p>
                      <div className="flex gap-2">
                        <input type="datetime-local" id={`schedule-${auction.id}`} className="input-field flex-1" />
                        <button onClick={() => approveAuction(auction.id)} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition">Approve</button>
                        <button onClick={() => rejectAuction(auction.id)} className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-semibold transition">Reject</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'disputes' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="text-3xl font-bold text-harar-brown mb-8">Disputes</h1>
              <div className="card text-center py-12"><p>No active disputes</p></div>
            </motion.div>
          )}

          {selectedUser && (
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-harar-brown">Profile Verification Details</h2>
                  <button onClick={() => setSelectedUser(null)} className="dashboard-icon-btn">
                    <XCircle className="h-5 w-5 text-harar-brown" />
                  </button>
                </div>

                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <p><span className="font-semibold text-harar-brown">Name:</span> {selectedUser.name}</p>
                    <p><span className="font-semibold text-harar-brown">Email:</span> {selectedUser.email}</p>
                    <p><span className="font-semibold text-harar-brown">Role:</span> {selectedUser.role}</p>
                    <p><span className="font-semibold text-harar-brown">Phone:</span> {selectedUser.phone || 'Not provided'}</p>
                    <p><span className="font-semibold text-harar-brown">Location:</span> {selectedUser.location || 'Not provided'}</p>
                    <p><span className="font-semibold text-harar-brown">National ID:</span> {selectedUser.national_id || 'Not provided'}</p>
                    <p><span className="font-semibold text-harar-brown">Skills:</span> {selectedUser.skills || 'Not provided'}</p>
                    <p><span className="font-semibold text-harar-brown">Bio:</span> {selectedUser.bio || 'Not provided'}</p>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-harar-brown">Verification:</span>
                      {renderVerificationPill(selectedUser.verification_status || (selectedUser.is_verified ? 'verified' : 'pending'))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-harar-brown">Profile:</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${selectedUser.profile_completed ? 'bg-sky-100 text-sky-700 border border-sky-200' : 'bg-gray-100 text-gray-700 border border-gray-200'}`}>
                        {selectedUser.profile_completed ? 'Completed' : 'Incomplete'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="font-semibold text-harar-brown mb-3">National ID Photo</p>
                    {selectedUser.national_id_photo ? (
                      <img
                        src={resolveMediaUrl(selectedUser.national_id_photo)}
                        alt="National ID"
                        className="w-full max-h-80 object-contain rounded-xl border border-gray-200 bg-gray-50"
                      />
                    ) : (
                      <div className="w-full h-48 rounded-xl border border-dashed border-gray-300 flex items-center justify-center text-gray-500">
                        No national ID photo uploaded
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-6 border-t border-gray-200 flex flex-wrap gap-3 justify-end">
                  <button
                    onClick={async () => {
                      await updateVerificationStatus(selectedUser.id, 'verified');
                      setSelectedUser(null);
                    }}
                    disabled={!selectedUser.profile_completed}
                    className={`px-4 py-2 rounded-lg font-semibold text-white transition inline-flex items-center gap-2 ${selectedUser.profile_completed ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-gray-300 cursor-not-allowed'}`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Verify
                  </button>
                  <button
                    onClick={async () => {
                      await updateVerificationStatus(selectedUser.id, 'pending');
                      setSelectedUser(null);
                    }}
                    className="px-4 py-2 rounded-lg font-semibold text-white bg-amber-500 hover:bg-amber-600 transition inline-flex items-center gap-2"
                  >
                    <UserCheck className="h-4 w-4" />
                    Set Pending
                  </button>
                  <button
                    onClick={async () => {
                      await updateVerificationStatus(selectedUser.id, 'rejected');
                      setSelectedUser(null);
                    }}
                    className="px-4 py-2 rounded-lg font-semibold text-white bg-rose-600 hover:bg-rose-700 transition inline-flex items-center gap-2"
                  >
                    <ShieldX className="h-4 w-4" />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
