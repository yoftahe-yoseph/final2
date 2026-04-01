<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Product;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function index(Request $request)
    {
        $buyerId = $request->query('buyer_id');
        if (!$buyerId) {
            return response()->json(['success' => false, 'message' => 'buyer_id required'], 400);
        }

        $cartItems = Cart::where('buyer_id', $buyerId)
            ->with('product')
            ->get()
            ->filter(fn ($item) => $item->product)
            ->map(fn($item) => [
                'id' => $item->product_id,
                'name' => $item->product->name,
                'price' => $item->product->price,
                'discount' => $item->product->discount,
                'images' => is_array($item->product->images) ? $item->product->images : [$item->product->images],
                'artisanName' => $item->product->artisan_name,
                'stock' => (int) $item->product->stock,
                'isActive' => (bool) $item->product->is_active,
                'quantity' => $item->quantity,
                'cartId' => $item->id,
            ]);

        return response()->json(['success' => true, 'items' => $cartItems]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'buyer_id' => 'required|integer',
            'product_id' => 'required|integer',
            'quantity' => 'required|integer|min:1',
        ]);

        $product = Product::find($validated['product_id']);
        if (!$product || !$product->is_active) {
            return response()->json(['success' => false, 'message' => 'This product is no longer available.'], 422);
        }

        if ((int) $product->stock < (int) $validated['quantity']) {
            return response()->json([
                'success' => false,
                'message' => "Insufficient stock for {$product->name}. Available: {$product->stock}.",
            ], 422);
        }

        $cartItem = Cart::updateOrCreate(
            ['buyer_id' => $validated['buyer_id'], 'product_id' => $validated['product_id']],
            ['quantity' => $validated['quantity']]
        );

        return response()->json(['success' => true, 'item' => $cartItem]);
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'quantity' => 'required|integer|min:1',
        ]);

        $cartItem = Cart::find($id);
        if (!$cartItem) {
            return response()->json(['success' => false, 'message' => 'Cart item not found'], 404);
        }

        $product = Product::find($cartItem->product_id);
        if (!$product || !$product->is_active) {
            return response()->json(['success' => false, 'message' => 'This product is no longer available.'], 422);
        }

        if ((int) $product->stock < (int) $validated['quantity']) {
            return response()->json([
                'success' => false,
                'message' => "Insufficient stock for {$product->name}. Available: {$product->stock}.",
            ], 422);
        }

        $cartItem->update(['quantity' => $validated['quantity']]);
        return response()->json(['success' => true, 'item' => $cartItem]);
    }

    public function destroy(Request $request, $id)
    {
        $cartItem = Cart::find($id);
        if (!$cartItem) {
            return response()->json(['success' => false, 'message' => 'Cart item not found'], 404);
        }

        $cartItem->delete();
        return response()->json(['success' => true]);
    }

    public function clear(Request $request)
    {
        $buyerId = $request->query('buyer_id');
        if (!$buyerId) {
            return response()->json(['success' => false, 'message' => 'buyer_id required'], 400);
        }

        Cart::where('buyer_id', $buyerId)->delete();
        return response()->json(['success' => true]);
    }
}
