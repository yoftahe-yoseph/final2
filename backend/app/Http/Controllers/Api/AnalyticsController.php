<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Review;
use App\Models\Wishlist;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AnalyticsController extends Controller
{
    public function index(Request $request)
    {
        $userId = $request->user_id;
        $role = $request->role;

        if ($role === 'artisan') {
            $products = Product::where('artisan_id', $userId)->get();

            $baseItemsQuery = DB::table('order_items')
                ->join('products', 'order_items.product_id', '=', 'products.id')
                ->join('orders', 'order_items.order_id', '=', 'orders.id')
                ->where('products.artisan_id', $userId);

            $totalRevenue = (clone $baseItemsQuery)->sum(DB::raw('order_items.quantity * order_items.price'));
            $totalOrders = (clone $baseItemsQuery)->distinct('orders.id')->count('orders.id');

            $bestSellingProducts = (clone $baseItemsQuery)
                ->select(
                    'products.id as product_id',
                    'order_items.product_name as product_name',
                    DB::raw('SUM(order_items.quantity) as units_sold'),
                    DB::raw('SUM(order_items.quantity * order_items.price) as revenue')
                )
                ->groupBy('products.id', 'order_items.product_name')
                ->orderByDesc('units_sold')
                ->limit(5)
                ->get();

            $lineItems = (clone $baseItemsQuery)
                ->select('orders.created_at', DB::raw('(order_items.quantity * order_items.price) as line_total'))
                ->get();

            $monthlySales = collect($lineItems)
                ->groupBy(function ($row) {
                    return Carbon::parse($row->created_at)->format('M');
                })
                ->map(function ($rows, $month) {
                    return [
                        'month' => $month,
                        'sales' => $rows->sum('line_total'),
                    ];
                })
                ->values();

            $categoryDistribution = $products
                ->groupBy('category')
                ->map(function ($group, $category) {
                    return [
                        'category' => $category,
                        'count' => $group->count(),
                    ];
                })
                ->values();

            $totalReviews = (int) $products->sum('reviews');
            $weightedRatings = (float) $products->sum(function ($product) {
                return ((float) $product->rating) * ((int) $product->reviews);
            });
            $averageRating = $totalReviews > 0
                ? round($weightedRatings / $totalReviews, 1)
                : round((float) ($products->avg('rating') ?? 0), 1);

            $topRatedProducts = $products
                ->sortByDesc(function ($product) {
                    return (((float) $product->rating) * 1000) + ((int) $product->reviews);
                })
                ->take(5)
                ->values()
                ->map(function ($product) {
                    return [
                        'product_id' => $product->id,
                        'product_name' => $product->name,
                        'rating' => (float) $product->rating,
                        'reviews' => (int) $product->reviews,
                    ];
                });

            return response()->json([
                'totalRevenue' => (float) $totalRevenue,
                'totalOrders' => (int) $totalOrders,
                'activeProducts' => $products->where('is_active', true)->count(),
                'categoryDistribution' => $categoryDistribution,
                'monthlySales' => $monthlySales,
                'bestSellingProducts' => $bestSellingProducts,
                'customerFeedback' => [
                    'averageRating' => $averageRating,
                    'totalReviews' => $totalReviews,
                    'topRatedProducts' => $topRatedProducts,
                ],
            ]);
        }

        if ($role === 'buyer') {
            $orders = DB::table('orders')->where('buyer_id', $userId);

            $totalSpent = (clone $orders)->sum('total');
            $totalOrders = (clone $orders)->count();
            $wishlistCount = Wishlist::where('buyer_id', $userId)->count();
            $reviewCount = Review::where('buyer_id', $userId)->count();

            $monthlySpending = (clone $orders)
                ->select('created_at', 'total')
                ->get()
                ->groupBy(function ($order) {
                    return Carbon::parse($order->created_at)->format('M');
                })
                ->map(function ($rows, $month) {
                    return [
                        'month' => $month,
                        'sales' => $rows->sum('total'),
                    ];
                })
                ->values();

            $categoryDistribution = DB::table('orders')
                ->join('order_items', 'orders.id', '=', 'order_items.order_id')
                ->join('products', 'order_items.product_id', '=', 'products.id')
                ->where('orders.buyer_id', $userId)
                ->select('products.category', DB::raw('COUNT(*) as count'))
                ->groupBy('products.category')
                ->get();

            return response()->json([
                'totalSpent' => (float) $totalSpent,
                'totalOrders' => (int) $totalOrders,
                'wishlistCount' => (int) $wishlistCount,
                'reviewCount' => (int) $reviewCount,
                'monthlySales' => $monthlySpending,
                'categoryDistribution' => $categoryDistribution,
            ]);
        }

        return response()->json(['success' => true]);
    }
}
