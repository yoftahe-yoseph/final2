<?php

namespace App\Http\Controllers\Api;

use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;

class ProductController
{
    public function index()
    {
        return response()->json(Product::orderByDesc('created_at')->get());
    }

    public function store(Request $request)
    {
        $artisan = User::find($request->artisan_id);

        if (!$artisan || $artisan->role !== 'artisan') {
            return response()->json(['success' => false, 'message' => 'Valid artisan account is required.'], 422);
        }

        if (!$artisan->is_active) {
            return response()->json(['success' => false, 'message' => 'Your account is inactive. Contact admin.'], 403);
        }

        if ($artisan->verification_status !== 'verified' || !$artisan->profile_completed) {
            return response()->json(['success' => false, 'message' => 'Complete your profile and wait for admin verification before posting products.'], 403);
        }

        $data = $request->all();
        if (is_string($data['images'] ?? null)) {
            $data['images'] = json_decode($data['images'], true);
        }
        $product = Product::create($data);
        return response()->json(['success' => true, 'product' => $product]);
    }

    public function update(Request $request, $id)
    {
        $product = Product::find($id);
        $data = $request->all();
        if (is_string($data['images'] ?? null)) {
            $data['images'] = json_decode($data['images'], true);
        }
        $product->update($data);
        return response()->json(['success' => true, 'product' => $product]);
    }

    public function destroy($id)
    {
        Product::destroy($id);
        return response()->json(['success' => true]);
    }
}
