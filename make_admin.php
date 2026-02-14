<?php

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

// Get email from command line argument
$email = $argv[1] ?? null;

if (!$email) {
    echo "Usage: php make_admin.php <email>\n";
    echo "\nExample: php make_admin.php billgates@sksu.edu.ph\n";
    exit(1);
}

$user = App\Models\User::where('email', $email)->first();

if (!$user) {
    echo "Error: User with email '$email' not found.\n";
    exit(1);
}

if ($user->role === 'admin') {
    echo "User '{$user->name}' is already an admin.\n";
    exit(0);
}

$user->update(['role' => 'admin']);

echo "✓ Successfully made '{$user->name}' an admin!\n";
echo "  Email: {$user->email}\n";
echo "  Role: {$user->role}\n\n";
echo "They need to log out and log back in to see the Admin Panel link.\n";
