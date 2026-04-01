<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class OrderController extends Controller
{
    private array $allowedStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    private array $allowedPaymentStatuses = ['pending', 'paid', 'failed'];
    private array $allowedPaymentMethods = ['mpesa', 'telebirr', 'cbe', 'bank', 'cash'];

    public function store(Request $request)
    {
        // Log the incoming request for debugging
        \Log::info('Order store request received', [
            'all_data' => $request->all(),
            'buyer_id' => $request->buyer_id,
            'payment_method' => $request->payment_method,
            'order_items_count' => is_array($request->order_items) ? count($request->order_items) : 0,
            'order_items' => $request->order_items
        ]);

        try {
            // Debug logging
            \Log::info('Order creation attempt', [
                'buyer_id' => $request->buyer_id,
                'request_data' => $request->all()
            ]);

            $buyer = User::find($request->buyer_id);

            \Log::info('Buyer found', [
                'buyer_exists' => $buyer ? true : false,
                'buyer_data' => $buyer ? [
                    'id' => $buyer->id,
                    'role' => $buyer->role,
                    'is_active' => $buyer->is_active,
                    'verification_status' => $buyer->verification_status,
                    'profile_completed' => $buyer->profile_completed,
                ] : null
            ]);

            if (!$buyer || $buyer->role !== 'buyer') {
                \Log::error('Buyer validation failed', [
                    'buyer_exists' => $buyer ? true : false,
                    'buyer_role' => $buyer?->role,
                    'expected_role' => 'buyer'
                ]);
                return response()->json(['success' => false, 'message' => 'Valid buyer account is required.'], 422);
            }

            if (!$buyer->is_active) {
                return response()->json(['success' => false, 'message' => 'Your account is inactive. Contact admin.'], 403);
            }

            // Temporarily relax profile completion requirement for testing
            if ($buyer->verification_status !== 'verified') {
                return response()->json(['success' => false, 'message' => 'Your account must be verified before buying products.'], 403);
            }

            $paymentMethod = strtolower((string) $request->payment_method);
            \Log::info('Payment method validation', [
                'payment_method' => $paymentMethod,
                'allowed_methods' => $this->allowedPaymentMethods
            ]);
            
            if (!in_array($paymentMethod, $this->allowedPaymentMethods, true)) {
                \Log::error('Unsupported payment method', [
                    'provided' => $paymentMethod,
                    'allowed' => $this->allowedPaymentMethods
                ]);
                return response()->json(['success' => false, 'message' => 'Unsupported payment method.'], 422);
            }

            \Log::info('Order items validation', [
                'has_order_items' => $request->has('order_items'),
                'order_items' => $request->order_items,
                'is_array' => is_array($request->order_items),
                'count' => is_array($request->order_items) ? count($request->order_items) : 0
            ]);

            if (!$request->has('order_items') || !is_array($request->order_items) || count($request->order_items) === 0) {
                \Log::error('Invalid order items', [
                    'has_order_items' => $request->has('order_items'),
                    'order_items' => $request->order_items,
                    'is_array' => is_array($request->order_items),
                    'count' => is_array($request->order_items) ? count($request->order_items) : 0
                ]);
                return response()->json(['success' => false, 'message' => 'Order items are required.'], 422);
            }

            $order = DB::transaction(function () use ($request) {
                $orderData = $request->except('order_items');
                $orderData['order_number'] = 'ORD-' . time() . '-' . rand(1000, 9999);
                $orderData['status'] = strtolower((string) ($orderData['status'] ?? 'pending'));
                $orderData['payment_status'] = strtolower((string) ($orderData['payment_status'] ?? 'pending'));
                $orderData['payment_method'] = strtolower((string) ($orderData['payment_method'] ?? 'cash'));

                $order = Order::create($orderData);

                foreach ($request->order_items as $index => $item) {
                    $productId = (int) ($item['product_id'] ?? 0);
                    $quantity = (int) ($item['quantity'] ?? 0);

                    \Log::info("Processing order item {$index}", [
                        'product_id' => $productId,
                        'quantity' => $quantity,
                        'item_data' => $item
                    ]);

                    if ($productId <= 0 || $quantity <= 0) {
                        \Log::error('Invalid product or quantity', [
                            'product_id' => $productId,
                            'quantity' => $quantity,
                            'item_index' => $index
                        ]);
                        throw new \RuntimeException('Invalid product or quantity in order items.');
                    }

                    $product = Product::lockForUpdate()->find($productId);
                    \Log::info('Product lookup', [
                        'product_found' => $product ? true : false,
                        'product_data' => $product ? [
                            'id' => $product->id,
                            'name' => $product->name,
                            'is_active' => $product->is_active,
                            'stock' => $product->stock
                        ] : null
                    ]);
                    
                    if (!$product || !$product->is_active) {
                        \Log::error('Product unavailable', [
                            'product_id' => $productId,
                            'product_exists' => $product ? true : false,
                            'is_active' => $product?->is_active
                        ]);
                        throw new \RuntimeException('One or more products are unavailable.');
                    }

                    if ((int) $product->stock < $quantity) {
                        \Log::error('Insufficient stock', [
                            'product_id' => $productId,
                            'requested_quantity' => $quantity,
                            'available_stock' => $product->stock
                        ]);
                        throw new \RuntimeException("Insufficient stock for {$product->name}. Available: {$product->stock}.");
                    }

                    $linePrice = (float) ($item['price'] ?? $product->price);

                    $order->items()->create([
                        'product_id' => $product->id,
                        'product_name' => $item['product_name'] ?? $product->name,
                        'quantity' => $quantity,
                        'price' => $linePrice,
                    ]);

                    $product->stock = max(0, (int) $product->stock - $quantity);
                    if ((int) $product->stock === 0) {
                        $product->is_active = false;
                    }
                    $product->save();
                }

                return $order->load('items');
            });

            // Send email notification to buyer
            $buyerForNotification = \App\Models\User::find($order->buyer_id);
            if ($buyerForNotification && $buyerForNotification->email) {
                $buyerForNotification->notify(new \App\Notifications\OrderPlacedNotification($order));
            }

            return response()->json(['success' => true, 'order' => $order]);
        } catch (\Exception $e) {
            \Log::error('Order creation error: ' . $e->getMessage());
            \Log::error('Exception trace: ' . $e->getTraceAsString());
            \Log::error('Request data: ' . json_encode($request->all()));
            
            return response()->json(['success' => false, 'message' => $e->getMessage()], 500);
        }
    }

    public function index(Request $request)
    {
        if ($request->artisan_id) {
            $artisanId = (int) $request->artisan_id;

            $orders = Order::whereHas('items.product', function ($query) use ($artisanId) {
                $query->where('artisan_id', $artisanId);
            })
                ->with(['buyer:id,name,email,phone', 'items.product:id,artisan_id'])
                ->orderByDesc('created_at')
                ->get()
                ->map(function (Order $order) use ($artisanId) {
                    $artisanItems = $order->items
                        ->filter(function ($item) use ($artisanId) {
                            return $item->product && (int) $item->product->artisan_id === $artisanId;
                        })
                        ->values();

                    if ($artisanItems->isEmpty()) {
                        return null;
                    }

                    $products = $artisanItems->map(function ($item) {
                        return [
                            'product_id' => $item->product_id,
                            'name' => $item->product_name,
                            'quantity' => (int) $item->quantity,
                            'price' => (float) $item->price,
                        ];
                    })->values();

                    $artisanTotal = $products->sum(function ($item) {
                        return $item['quantity'] * $item['price'];
                    });

                    return [
                        'id' => $order->id,
                        'order_number' => $order->order_number,
                        'buyer_name' => $order->buyer_name,
                        'buyerName' => $order->buyer_name,
                        'buyer_email' => $order->buyer?->email,
                        'buyerEmail' => $order->buyer?->email,
                        'buyer_phone' => $order->buyer?->phone,
                        'buyerPhone' => $order->buyer?->phone,
                        'buyer_address' => $order->delivery_address,
                        'buyerAddress' => $order->delivery_address,
                        'total' => (float) $artisanTotal,
                        'status' => strtolower((string) $order->status),
                        'payment_status' => strtolower((string) $order->payment_status),
                        'paymentStatus' => strtolower((string) $order->payment_status),
                        'payment_method' => $order->payment_method,
                        'created_at' => $order->created_at,
                        'products' => $products,
                        'items' => $products,
                    ];
                })
                ->filter()
                ->values();

            return response()->json($orders);
        } else {
            $orders = Order::where('buyer_id', $request->buyer_id)
                ->with('items')
                ->orderByDesc('created_at')
                ->get();
        }

        return response()->json($orders);
    }

    public function update(Request $request, $id)
    {
        $order = Order::find($id);

        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Order not found.'], 404);
        }

        $payload = [];

        if ($request->filled('status')) {
            $status = strtolower((string) $request->status);
            if (!in_array($status, $this->allowedStatuses, true)) {
                return response()->json(['success' => false, 'message' => 'Invalid order status.'], 422);
            }
            $payload['status'] = $status;
        }

        if ($request->filled('payment_status')) {
            $paymentStatus = strtolower((string) $request->payment_status);
            if (!in_array($paymentStatus, $this->allowedPaymentStatuses, true)) {
                return response()->json(['success' => false, 'message' => 'Invalid payment status.'], 422);
            }
            $payload['payment_status'] = $paymentStatus;
        }

        if (!empty($payload)) {
            $order->update($payload);
        }

        return response()->json(['success' => true, 'order' => $order]);
    }
}
