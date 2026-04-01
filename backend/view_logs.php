<?php

require_once 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$logFile = storage_path('logs/laravel.log');

if (file_exists($logFile)) {
    echo "=== Last 50 lines of Laravel log ===\n";
    $lines = file($logFile);
    $lastLines = array_slice($lines, -50);
    echo implode('', $lastLines);
} else {
    echo "Log file not found.\n";
}
