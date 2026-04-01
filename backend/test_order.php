<?php

require_once 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

// Test order creation
$orderData = [
    'buyer_id' => 12,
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

echo "Testing order creation...\n";
echo "Order data: " . json_encode($orderData, JSON_PRETTY_PRINT) . "\n";

try {
    // Simulate the OrderController store method
    $request = new \Illuminate\Http\Request();
    $request->merge($orderData);
    
    $controller = new \App\Http\Controllers\Api\OrderController();
    $response = $controller->store($request);
    
    echo "Response: " . $response->getContent() . "\n";
    echo "Status: " . $response->getStatusCode() . "\n";
} catch (\Exception $e) {
    echo "Exception: " . $e->getMessage() . "\n";
    echo "Trace: " . $e->getTraceAsString() . "\n";
}
