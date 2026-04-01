<?php

require_once 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

// Test buyer user
$buyer = \App\Models\User::where('email', 'buyer@example.com')->first();

if ($buyer) {
    echo "Buyer found:\n";
    echo "ID: " . $buyer->id . "\n";
    echo "Email: " . $buyer->email . "\n";
    echo "Role: " . $buyer->role . "\n";
    echo "Verification Status: " . $buyer->verification_status . "\n";
    echo "Is Active: " . ($buyer->is_active ? 'Yes' : 'No') . "\n";
    echo "Profile Completed: " . ($buyer->profile_completed ? 'Yes' : 'No') . "\n";
    echo "Phone: " . $buyer->phone . "\n";
    echo "Location: " . $buyer->location . "\n";
    echo "National ID: " . $buyer->national_id . "\n";
    echo "National ID Photo: " . $buyer->national_id_photo . "\n";
} else {
    echo "Buyer not found!\n";
}

// Test order creation
echo "\nTesting order creation...\n";
$orderData = [
    'buyer_id' => $buyer->id ?? 12,
    'buyer_name' => 'Test Buyer',
    'total' => 100,
    'status' => 'pending',
    'payment_method' => 'cash',
    'delivery_address' => 'Test Address',
    'order_items' => [
        [
            'product_id' => 1,
            'product_name' => 'Test Product',
            'quantity' => 1,
            'price' => 100
        ]
    ]
];

echo "Order data: " . json_encode($orderData, JSON_PRETTY_PRINT) . "\n";
