<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Http\Request;

class ProfileController
{
    private function buildProfilePayload(User $user): array
    {
        $profile = $user->toArray();
        // Keep backward compatibility with older frontend payload key.
        $profile['skill'] = $user->skills;

        return $profile;
    }

    public function show(Request $request)
    {
        $user = User::find($request->user_id);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User not found'], 404);
        }

        $profile = $this->buildProfilePayload($user);

        return response()->json([
            'success' => true,
            'profile' => $profile,
            'data' => $profile,
            'profile_completed' => $user->profile_completed,
            'verification_status' => $user->verification_status,
        ]);
    }

    public function update(Request $request)
    {
        $user = User::find($request->user_id);
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'User not found'], 404);
        }
        
        $user->update([
            'name' => $request->name,
            'bio' => $request->bio,
            'location' => $request->location,
            'skills' => $request->skills ?? $request->skill,
            'phone' => $request->phone,
            'national_id' => $request->national_id,
            'national_id_photo' => $request->national_id_photo,
        ]);

        $user->refresh();

        if (in_array($user->role, ['buyer', 'artisan'], true) && $user->profile_completed && $user->verification_status !== 'verified') {
            $user->verification_status = 'pending';
            $user->is_verified = false;
            $user->save();
            $user->refresh();
        }

        $profile = $this->buildProfilePayload($user);
        
        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully',
            'profile' => $profile,
            'data' => $profile,
            'profile_completed' => $user->profile_completed,
            'verification_status' => $user->verification_status,
        ]);
    }
}
