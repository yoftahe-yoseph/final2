<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController
{
    public function register(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|email|unique:users,email',
                'password' => 'required|string|min:6',
                'role' => 'nullable|in:buyer,artisan,admin',
            ]);

            $user = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'role' => $request->role ?? 'buyer',
                'is_verified' => false,
                'verification_status' => 'pending',
                'phone' => $request->phone ?? null,
                'location' => $request->location ?? null,
            ]);
            
            return response()->json(['success' => true, 'user' => $user]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false, 
                'error' => 'Validation failed',
                'messages' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Registration error: ' . $e->getMessage());
            return response()->json([
                'success' => false, 
                'error' => 'Registration failed: ' . $e->getMessage()
            ], 500);
        }
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $request->email)->first();
        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json(['success' => false, 'error' => 'Invalid credentials'], 401);
        }

        if (!$user->is_active) {
            return response()->json(['success' => false, 'error' => 'Your account is inactive. Contact admin.'], 403);
        }

        return response()->json(['success' => true, 'user' => $user]);
    }

    public function getArtisans()
    {
        return response()->json(User::where('role', 'artisan')->orderByDesc('created_at')->get());
    }

    public function getBuyers()
    {
        return response()->json(User::where('role', 'buyer')->orderByDesc('created_at')->get());
    }

    public function toggleStatus(Request $request)
    {
        $request->validate([
            'user_id' => 'required|integer|exists:users,id',
        ]);

        $user = User::find($request->user_id);
        $user->is_active = !$user->is_active;
        $user->save();
        return response()->json(['success' => true]);
    }

    public function updateVerificationStatus(Request $request)
    {
        $request->validate([
            'user_id' => 'required|integer|exists:users,id',
            'status' => 'required|in:pending,verified,rejected',
        ]);

        $user = User::findOrFail($request->user_id);

        if (!in_array($user->role, ['buyer', 'artisan'], true)) {
            return response()->json(['success' => false, 'error' => 'Only buyers and artisans can be verified.'], 422);
        }

        $user->verification_status = $request->status;
        $user->is_verified = $request->status === 'verified';
        $user->save();

        return response()->json(['success' => true, 'user' => $user]);
    }

    public function verificationSummary()
    {
        $scoped = User::whereIn('role', ['artisan', 'buyer'])->get();

        return response()->json([
            'totalUsers' => $scoped->count(),
            'totalArtisans' => $scoped->where('role', 'artisan')->count(),
            'totalBuyers' => $scoped->where('role', 'buyer')->count(),
            'pending' => $scoped->where('verification_status', 'pending')->count(),
            'verified' => $scoped->where('verification_status', 'verified')->count(),
            'rejected' => $scoped->where('verification_status', 'rejected')->count(),
        ]);
    }
}
