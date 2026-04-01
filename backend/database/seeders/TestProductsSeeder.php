<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class TestProductsSeeder extends Seeder
{
    public function run(): void
    {
        // First ensure we have artisans
        $artisans = [
            [
                'name' => 'Fatima Ahmed',
                'email' => 'fatima@example.com',
                'password' => bcrypt('password'),
                'role' => 'artisan',
                'is_verified' => true,
                'verification_status' => 'verified',
                'phone' => '+251912345678',
                'location' => 'Jugol, Harar',
                'is_active' => true,
            ],
            [
                'name' => 'Mohammed Hassan',
                'email' => 'mohammed@example.com',
                'password' => bcrypt('password'),
                'role' => 'artisan',
                'is_verified' => true,
                'verification_status' => 'verified',
                'phone' => '+251912345679',
                'location' => 'Harar City Center',
                'is_active' => true,
            ],
            [
                'name' => 'Zainab Ali',
                'email' => 'zainab@example.com',
                'password' => bcrypt('password'),
                'role' => 'artisan',
                'is_verified' => true,
                'verification_status' => 'verified',
                'phone' => '+251912345680',
                'location' => 'Jugol, Harar',
                'is_active' => true,
            ],
            [
                'name' => 'Aisha Ibrahim',
                'email' => 'aisha@example.com',
                'password' => bcrypt('password'),
                'role' => 'artisan',
                'is_verified' => true,
                'verification_status' => 'verified',
                'phone' => '+251912345681',
                'location' => 'Harar Old Town',
                'is_active' => true,
            ],
            [
                'name' => 'Maryam Osman',
                'email' => 'maryam@example.com',
                'password' => bcrypt('password'),
                'role' => 'artisan',
                'is_verified' => true,
                'verification_status' => 'verified',
                'phone' => '+251912345682',
                'location' => 'Harar City Center',
                'is_active' => true,
            ],
        ];

        // Insert artisans and get their IDs
        $createdArtisans = [];
        foreach ($artisans as $artisanData) {
            $artisan = DB::table('users')->insertGetId([
                'name' => $artisanData['name'],
                'email' => $artisanData['email'],
                'password' => $artisanData['password'],
                'role' => $artisanData['role'],
                'is_verified' => $artisanData['is_verified'],
                'verification_status' => $artisanData['verification_status'],
                'phone' => $artisanData['phone'],
                'location' => $artisanData['location'],
                'is_active' => $artisanData['is_active'],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $createdArtisans[] = $artisan;
        }

        $products = [
            [
                'name' => 'Traditional Harari Basket',
                'description' => 'Handwoven basket with traditional Harari patterns',
                'price' => 850.00,
                'discount' => 10,
                'category' => 'Baskets',
                'images' => json_encode(['/artisan-products/artisan-product-01.jpg']),
                'artisan_id' => $createdArtisans[0],
                'artisan_name' => 'Fatima Ahmed',
                'artisan_location' => 'Jugol, Harar',
                'stock' => 15,
                'rating' => 4.8,
                'reviews' => 24,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Handcrafted Coffee Set',
                'description' => 'Traditional Ethiopian coffee ceremony set',
                'price' => 1200.00,
                'discount' => 20,
                'category' => 'Pottery',
                'images' => json_encode(['/artisan-products/artisan-product-02.jpg']),
                'artisan_id' => $createdArtisans[1],
                'artisan_name' => 'Mohammed Hassan',
                'artisan_location' => 'Harar City Center',
                'stock' => 8,
                'rating' => 4.9,
                'reviews' => 31,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Woven Wall Hanging',
                'description' => 'Beautiful wall art with geometric designs',
                'price' => 650.00,
                'discount' => 15,
                'category' => 'Textiles',
                'images' => json_encode(['/artisan-products/artisan-product-03.jpg']),
                'artisan_id' => $createdArtisans[2],
                'artisan_name' => 'Zainab Ali',
                'artisan_location' => 'Jugol, Harar',
                'stock' => 20,
                'rating' => 4.7,
                'reviews' => 18,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Leather Pouch',
                'description' => 'Handmade leather pouch with embroidery',
                'price' => 450.00,
                'category' => 'Leather Goods',
                'images' => json_encode(['/artisan-products/artisan-product-04.jpg']),
                'artisan_id' => $createdArtisans[3],
                'artisan_name' => 'Aisha Ibrahim',
                'artisan_location' => 'Harar Old Town',
                'stock' => 30,
                'rating' => 4.6,
                'reviews' => 42,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Silver Necklace',
                'description' => 'Handcrafted silver necklace with pendant',
                'price' => 1250.00,
                'discount' => 10,
                'category' => 'Jewelry',
                'images' => json_encode(['/artisan-products/artisan-product-05.jpg']),
                'artisan_id' => $createdArtisans[4],
                'artisan_name' => 'Maryam Osman',
                'artisan_location' => 'Harar City Center',
                'stock' => 12,
                'rating' => 4.9,
                'reviews' => 22,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ];

        foreach ($products as $product) {
            DB::table('products')->insert($product);
        }
    }
}
