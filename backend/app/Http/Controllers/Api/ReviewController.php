<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReviewController extends Controller
{
    public function index(Request $request)
    {
        if ($request->buyer_id) {
            $reviews = Review::where('buyer_id', $request->buyer_id)
                ->orderByDesc('created_at')
                ->get();

            return response()->json($reviews);
        }

        if ($request->product_id) {
            $reviews = Review::where('product_id', $request->product_id)
                ->orderByDesc('created_at')
                ->get();

            return response()->json($reviews);
        }

        return response()->json(Review::orderByDesc('created_at')->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'buyer_id' => 'required|integer|exists:users,id',
            'product_id' => 'required|integer|exists:products,id',
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'nullable|string|max:2000',
        ]);

        $buyer = User::findOrFail($validated['buyer_id']);
        if ($buyer->role !== 'buyer') {
            return response()->json(['success' => false, 'message' => 'Only buyers can submit reviews.'], 422);
        }

        $product = Product::findOrFail($validated['product_id']);

        $hasPurchased = DB::table('orders')
            ->join('order_items', 'orders.id', '=', 'order_items.order_id')
            ->where('orders.buyer_id', $buyer->id)
            ->where('order_items.product_id', $product->id)
            ->whereIn('orders.status', ['processing', 'shipped', 'delivered'])
            ->exists();

        if (!$hasPurchased) {
            return response()->json(['success' => false, 'message' => 'You can only review products you have purchased.'], 403);
        }

        $review = Review::updateOrCreate(
            [
                'buyer_id' => $buyer->id,
                'product_id' => $product->id,
            ],
            [
                'buyer_name' => $buyer->name,
                'product_name' => $product->name,
                'rating' => $validated['rating'],
                'comment' => $validated['comment'] ?? '',
            ]
        );

        $stats = Review::where('product_id', $product->id)
            ->selectRaw('COUNT(*) as review_count, AVG(rating) as avg_rating')
            ->first();

        $product->reviews = (int) ($stats->review_count ?? 0);
        $product->rating = round((float) ($stats->avg_rating ?? 0), 1);
        $product->save();

        return response()->json(['success' => true, 'review' => $review]);
    }
}
