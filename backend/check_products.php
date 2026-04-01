<?php

require_once 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

echo "Available Products:\n";
$products = \App\Models\Product::take(5)->get(['id', 'name', 'is_active', 'stock']);

foreach ($products as $product) {
    echo "ID: {$product->id}, Name: {$product->name}, Active: " . ($product->is_active ? 'Yes' : 'No') . ", Stock: {$product->stock}\n";
}

echo "\nFirst product details:\n";
$firstProduct = \App\Models\Product::first();
if ($firstProduct) {
    echo "ID: {$firstProduct->id}\n";
    echo "Name: {$firstProduct->name}\n";
    echo "Price: {$firstProduct->price}\n";
    echo "Active: " . ($firstProduct->is_active ? 'Yes' : 'No') . "\n";
    echo "Stock: {$firstProduct->stock}\n";
    echo "Category: {$firstProduct->category}\n";
}
