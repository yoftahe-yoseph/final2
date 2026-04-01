<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class TestBuyerSeeder extends Seeder
{
    public function run(): void
    {
        // Create a verified buyer user with complete profile
        $buyerId = DB::table('users')->insertGetId([
            'name' => 'Test Buyer',
            'email' => 'buyer@example.com',
            'password' => Hash::make('password'),
            'role' => 'buyer',
            'is_verified' => true,
            'verification_status' => 'verified',
            'phone' => '+251912345690',
            'location' => 'Harar',
            'is_active' => true,
            'national_id' => '1234567890',
            'national_id_photo' => 'buyer_id_photo.jpg', // Add a placeholder
            'bio' => 'Test buyer account',
            'avatar' => 'buyer_avatar.jpg',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        echo "Test buyer created with ID: {$buyerId}\n";
        echo "Login credentials:\n";
        echo "Email: buyer@example.com\n";
        echo "Password: password\n";
    }
}
