<?php

require_once 'vendor/autoload.php';

$app = require_once 'bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

echo "Checking user ID 10:\n";
$user = \App\Models\User::find(10);

if ($user) {
    echo "ID: {$user->id}\n";
    echo "Email: {$user->email}\n";
    echo "Role: {$user->role}\n";
    echo "Active: " . ($user->is_active ? 'Yes' : 'No') . "\n";
    echo "Verification Status: {$user->verification_status}\n";
    echo "Profile Completed: " . ($user->profile_completed ? 'Yes' : 'No') . "\n";
} else {
    echo "User ID 10 not found!\n";
}

echo "\nAll users:\n";
$users = \App\Models\User::all(['id', 'email', 'role', 'is_active', 'verification_status']);
foreach ($users as $user) {
    echo "ID: {$user->id}, Email: {$user->email}, Role: {$user->role}, Active: " . ($user->is_active ? 'Yes' : 'No') . ", Verified: {$user->verification_status}\n";
}
