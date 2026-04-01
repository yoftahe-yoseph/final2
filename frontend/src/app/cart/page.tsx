'use client';

import { motion } from 'framer-motion';
import { Trash2, Plus, Minus, ArrowLeft, ShoppingBag, Check } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import { formatCurrency, calculateDiscount } from '@/utils/helpers';
import PaymentMethod from '@/components/ui/PaymentMethod';
import { useEffect, useState } from 'react';

export default function CartPage() {
  const { items, removeFromCart, updateQuantity, clearCart, total } = useCart();
  const [step, setStep] = useState<'cart' | 'review' | 'checkout' | 'confirmation'>('cart');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [shippingInfo, setShippingInfo] = useState({ name: '', phone: '', address: '', city: '' });
  const [orderId, setOrderId] = useState('');
  const searchParams = useSearchParams();

  useEffect(() => {
    const requestedStep = searchParams.get('step');
    if (requestedStep === 'checkout' || requestedStep === 'review' || requestedStep === 'cart') {
      setStep(requestedStep);
    }
  }, [searchParams]);

  const handleProceedToReview = () => {
    setStep('review');
  };

  const handleProceedToCheckout = () => {
    setStep('checkout');
  };

  const checkMpesaPaymentStatus = async (orderId: number) => {
    const maxAttempts = 20; // Check for up to 10 minutes
    let attempts = 0;
    
    const checkStatus = async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/orders/${orderId}`);
        const orderData = await res.json();
        
        if (orderData.success && orderData.order) {
          const order = orderData.order;
          if (order.payment_status === 'paid') {
            // Payment successful
            alert('M-Pesa payment completed successfully! Your order is confirmed.');
            window.dispatchEvent(new Event('orderCompleted'));
            localStorage.setItem('orderCompleted', Date.now().toString());
            return true;
          } else if (order.payment_status === 'failed') {
            // Payment failed
            alert('M-Pesa payment failed. Please try again or contact support.');
            return true;
          }
        }
        
        attempts++;
        if (attempts < maxAttempts) {
          // Check again in 30 seconds
          setTimeout(checkStatus, 30000);
        }
        
        return false;
      } catch (error) {
        console.error('Error checking payment status:', error);
        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(checkStatus, 30000);
        }
        return false;
      }
    };
    
    // Start checking after 30 seconds
    setTimeout(checkStatus, 30000);
  };

  const handlePlaceOrder = async () => {
    if (!paymentMethod || !shippingInfo.name || !shippingInfo.phone || !shippingInfo.address) {
      alert('Please fill all required fields');
      return;
    }

    const invalidItems = items.filter((item) => !item.cartId || !Number.isInteger(Number(item.id)));
    console.log('Cart items:', items);
    console.log('Invalid items (non-numeric IDs):', invalidItems);
    
    if (invalidItems.length > 0) {
      alert('Some items in your cart are showcase previews and cannot be ordered. Remove them, then place your order again.');
      return;
    }

    const orderItems = items.map(item => ({
      product_id: Number(item.id),
      product_name: item.name,
      quantity: item.quantity,
      price: item.discount ? item.price * (1 - item.discount / 100) : item.price,
    }));

    console.log('Order items being created:', orderItems);

    const orderTotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    type AvailabilityProduct = {
      id: number | string;
      is_active?: boolean;
      stock?: number;
    };

    try {
      const availabilityRes = await fetch('http://localhost:8000/api/products');
      const availabilityData = await availabilityRes.json();
      const availabilityList: AvailabilityProduct[] = Array.isArray(availabilityData)
        ? availabilityData
        : Array.isArray(availabilityData?.products)
          ? availabilityData.products
          : [];

      const availabilityById = new Map<number, { isActive: boolean; stock: number }>();
      availabilityList.forEach((product) => {
        const productId = Number(product.id);
        if (!Number.isInteger(productId)) return;

        availabilityById.set(productId, {
          isActive: Boolean(product.is_active),
          stock: Number(product.stock ?? 0),
        });
      });

      const unavailableItems = items.filter((item) => {
        const latest = availabilityById.get(Number(item.id));
        if (!latest) return true;
        if (!latest.isActive) return true;
        return latest.stock < item.quantity;
      });

      if (unavailableItems.length > 0) {
        unavailableItems.forEach((item) => removeFromCart(item.id));
        const names = unavailableItems.map((item) => item.name).join(', ');
        alert(`Some products became unavailable and were removed from your cart: ${names}. Please review your cart and place the order again.`);
        return;
      }
    } catch (availabilityError) {
      console.error('Availability check failed:', availabilityError);
      alert('Could not verify product availability. Please try again.');
      return;
    }

    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      console.log('Current user from localStorage:', currentUser);
      
      if (!currentUser.id) {
        alert('Please log in to place an order');
        return;
      }

      const orderData = {
        buyer_id: currentUser.id,
        buyer_name: shippingInfo.name,
        total: orderTotal,
        status: 'pending',
        payment_method: paymentMethod,
        delivery_address: shippingInfo.address,
        order_items: orderItems,
      };

      console.log('Order data being sent:', JSON.stringify(orderData, null, 2));

      const res = await fetch('http://localhost:8000/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });

      const data = await res.json();
      
      console.log('API response:', JSON.stringify(data, null, 2));
      console.log('Response status:', res.status);
      console.log('Response headers:', Object.fromEntries(res.headers.entries()));

      if (data.success) {
        // Handle payment based on method
        if (paymentMethod === 'mpesa') {
          const mpesaRes = await fetch('http://localhost:8000/api/payments/mpesa/stk-push', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phone_number: shippingInfo.phone,
              amount: orderTotal,
              order_id: data.order?.id,
              account_reference: data.order?.order_number,
              transaction_desc: `Payment for ${data.order?.order_number || 'order'}`,
            }),
          });

          const mpesaData = await mpesaRes.json();
          if (!mpesaRes.ok || !mpesaData.success) {
              const backendReason = mpesaData?.error || mpesaData?.message || 'Unknown payment error.';
              const isConfigError =
                mpesaData?.code === 'MPESA_NOT_CONFIGURED' ||
                String(backendReason).toLowerCase().includes('not configured');

              if (isConfigError) {
                alert(
                  'Order created (#' +
                    data.order?.order_number +
                    '), but payment is pending because M-Pesa is not configured on this server. Please ask an admin to set MPESA_* environment variables, then retry payment for this order.'
                );
              } else {
                alert(
                  'Order created (#' +
                    data.order?.order_number +
                    '), but M-Pesa initiation failed: ' +
                    backendReason
                );
              }
              // Don't proceed to confirmation on payment failure
              return;
          } else {
            alert('M-Pesa prompt sent. Complete payment on your phone to finalize this order.');
            // Show confirmation but note payment is pending
            setOrderId(data.order?.order_number || 'ORD-' + Date.now());
            setStep('confirmation');
            clearCart();
            
            // Start checking payment status
            if (data.order?.id) {
              checkMpesaPaymentStatus(data.order.id);
            }
          }
        } else if (paymentMethod === 'cash') {
          // Cash on delivery - immediately confirm order
          alert('Order placed successfully! You will pay cash on delivery.');
          setOrderId(data.order?.order_number || 'ORD-' + Date.now());
          setStep('confirmation');
          clearCart();
          
          // Trigger order completion event
          window.dispatchEvent(new Event('orderCompleted'));
          localStorage.setItem('orderCompleted', Date.now().toString());
        } else if (paymentMethod === 'bank') {
          // Bank transfer - show instructions
          alert('Order placed! Please transfer the amount to our bank account and reference order #' + (data.order?.order_number || 'ORD-' + Date.now()));
          setOrderId(data.order?.order_number || 'ORD-' + Date.now());
          setStep('confirmation');
          clearCart();
          
          // Trigger order completion event
          window.dispatchEvent(new Event('orderCompleted'));
          localStorage.setItem('orderCompleted', Date.now().toString());
        } else {
          // Other payment methods (telebirr, cbe) - show pending message
          alert('Order placed! Payment processing for ' + paymentMethod.toUpperCase() + ' will be completed soon.');
          setOrderId(data.order?.order_number || 'ORD-' + Date.now());
          setStep('confirmation');
          clearCart();
          
          // Trigger order completion event
          window.dispatchEvent(new Event('orderCompleted'));
          localStorage.setItem('orderCompleted', Date.now().toString());
        }
      } else {
        console.error('Order creation failed:', data);
        const errorMessage = data.message || data.error || 'Unknown error';
        const errorDetails = data.errors ? JSON.stringify(data.errors) : '';
        alert('Failed to place order: ' + errorMessage + (errorDetails ? '\nDetails: ' + errorDetails : ''));
      }
    } catch (err) {
      console.error('Order error:', err);
      alert('Error placing order: ' + err);
    }
  };

  if (items.length === 0 && step !== 'confirmation') {
    return (
      <div className="min-h-screen bg-harar-cream flex items-center justify-center">
        <div className="text-center">
          <ShoppingBag className="h-24 w-24 text-harar-brown/30 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-harar-brown mb-2">Your cart is empty</h2>
          <p className="text-harar-brown/70 mb-6">Add some products to get started</p>
          <Link href="/marketplace" className="btn-primary">Browse Products</Link>
        </div>
      </div>
    );
  }

  if (step === 'confirmation') {
    return (
      <div className="min-h-screen bg-harar-cream flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card max-w-md text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-harar-brown mb-2">Order Placed Successfully!</h1>
          <div className="mb-6">
            <p className="text-sm text-harar-brown/60">Order ID</p>
            <p className="text-xl font-bold text-harar-brown">{orderId}</p>
          </div>
          <p className="text-sm text-harar-brown/70 mb-6">
            Thank you for your order! You will receive a confirmation email shortly with tracking information.
            {paymentMethod === 'mpesa' && ' Please complete the M-Pesa payment on your phone.'}
            {paymentMethod === 'cash' && ' You will pay cash on delivery.'}
            {paymentMethod === 'bank' && ' Please complete the bank transfer using your order number as reference.'}
          </p>
          
          <div className="space-y-3">
            <Link href="/buyer" className="btn-primary w-full">
              View Order History
            </Link>
            <Link href="/marketplace" className="btn-secondary w-full">
              Continue Shopping
            </Link>
          </div>
          
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Next Steps:</strong><br/>
              1. Check your email for order confirmation<br/>
              {paymentMethod === 'mpesa' && '2. Complete M-Pesa payment on your phone<br/>'}
              {paymentMethod === 'cash' && '2. Prepare cash for delivery<br/>'}
              {paymentMethod === 'bank' && '2. Transfer amount to our bank account<br/>'}
              3. Track your order status in your dashboard
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-harar-cream">
      <div className="bg-transparent sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link href="/marketplace" className="flex items-center gap-2 text-harar-brown hover:text-harar-gold transition">
              <ArrowLeft className="h-5 w-5" />
              <span className="font-semibold">Continue Shopping</span>
            </Link>
            <h1 className="text-2xl font-bold text-harar-brown">
              {step === 'cart' && 'Shopping Cart'}
              {step === 'review' && 'Order Review'}
              {step === 'checkout' && 'Checkout'}
            </h1>
            <div className="w-20"></div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="flex justify-center gap-8 mb-8">
          {['cart', 'review', 'checkout'].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                step === s ? 'bg-harar-gold text-white' : 'bg-harar-sand text-harar-brown'
              }`}>
                {['cart', 'review', 'checkout'].indexOf(s) + 1}
              </div>
              <span className="text-sm font-semibold text-harar-brown capitalize">{s}</span>
            </div>
          ))}
        </div>

        {/* Cart Step */}
        {step === 'cart' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="space-y-4">
                {items.map((item) => {
                  const price = item.discount ? calculateDiscount(item.price, item.discount) : item.price;
                  return (
                    <motion.div key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card">
                      <div className="flex gap-4">
                        <img src={item.images[0]} alt={item.name} className="w-24 h-24 object-cover rounded-lg" />
                        <div className="flex-1">
                          <h3 className="font-semibold text-harar-brown mb-1">{item.name}</h3>
                          <p className="text-sm text-harar-brown/70 mb-2">{item.artisanName}</p>
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                              <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 rounded bg-harar-sand hover:bg-harar-clay hover:text-white transition">
                                <Minus className="h-4 w-4" />
                              </button>
                              <span className="w-8 text-center font-semibold">{item.quantity}</span>
                              <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 rounded bg-harar-sand hover:bg-harar-clay hover:text-white transition">
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                            <span className="text-lg font-bold text-harar-gold">{formatCurrency(price * item.quantity)}</span>
                          </div>
                        </div>
                        <button onClick={() => removeFromCart(item.id)} className="p-2 hover:bg-red-50 rounded-lg transition h-fit">
                          <Trash2 className="h-5 w-5 text-red-600" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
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
                  <div className="border-t border-harar-sand pt-3 flex justify-between">
                    <span className="text-lg font-bold text-harar-brown">Total</span>
                    <span className="text-2xl font-bold text-harar-gold">{formatCurrency(total)}</span>
                  </div>
                </div>
                <button onClick={handleProceedToReview} className="btn-primary w-full">Review Order</button>
              </div>
            </div>
          </div>
        )}

        {/* Review Step */}
        {step === 'review' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="card">
                <h2 className="text-xl font-bold text-harar-brown mb-4">Order Items</h2>
                <div className="space-y-3">
                  {items.map((item) => {
                    const price = item.discount ? calculateDiscount(item.price, item.discount) : item.price;
                    return (
                      <div key={item.id} className="flex justify-between items-center pb-3 border-b border-harar-sand/30">
                        <div>
                          <p className="font-semibold text-harar-brown">{item.name}</p>
                          <p className="text-sm text-harar-brown/70">{item.artisanName} × {item.quantity}</p>
                        </div>
                        <span className="font-bold text-harar-gold">{formatCurrency(price * item.quantity)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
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
                  <div className="border-t border-harar-sand pt-3 flex justify-between">
                    <span className="text-lg font-bold text-harar-brown">Total</span>
                    <span className="text-2xl font-bold text-harar-gold">{formatCurrency(total)}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <button onClick={() => setStep('cart')} className="btn-secondary w-full">Back to Cart</button>
                  <button onClick={handleProceedToCheckout} className="btn-primary w-full">Continue to Checkout</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Checkout Step */}
        {step === 'checkout' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* Shipping Information */}
              <div className="card">
                <h2 className="text-xl font-bold text-harar-brown mb-4">Shipping Information</h2>
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={shippingInfo.name}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, name: e.target.value })}
                    className="input-field"
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={shippingInfo.phone}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, phone: e.target.value })}
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Address"
                    value={shippingInfo.address}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, address: e.target.value })}
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="City"
                    value={shippingInfo.city}
                    onChange={(e) => setShippingInfo({ ...shippingInfo, city: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="card">
                <h2 className="text-xl font-bold text-harar-brown mb-4">Payment Method</h2>
                <PaymentMethod onSelect={setPaymentMethod} />
              </div>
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
                  <div className="border-t border-harar-sand pt-3 flex justify-between">
                    <span className="text-lg font-bold text-harar-brown">Total</span>
                    <span className="text-2xl font-bold text-harar-gold">{formatCurrency(total)}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <button onClick={() => setStep('review')} className="btn-secondary w-full">Back</button>
                  <button onClick={handlePlaceOrder} className="btn-primary w-full">
                    Place Order
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
