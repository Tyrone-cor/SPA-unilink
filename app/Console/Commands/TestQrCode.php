<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class TestQrCode extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'test:qr {user_id}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Test QR code generation for a specific user';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $userId = $this->argument('user_id');
        $user = User::find($userId);

        if (! $user) {
            $this->error('User not found!');
            return 1;
        }

        $this->info('Testing QR code generation for: ' . $user->name);
        $this->info('Email: ' . $user->email);
        
        // Check profile completion
        $isComplete = $user->isProfileComplete();
        $this->info('Profile Complete: ' . ($isComplete ? 'YES' : 'NO'));
        
        if (! $isComplete) {
            $this->warn('Profile is not complete. Missing fields:');
            $missingFields = $user->getMissingProfileFields();
            foreach ($missingFields as $field) {
                $this->line('  - ' . $field);
            }
            return 1;
        }

        // Try to generate QR code
        $this->info('Attempting to generate QR code...');
        
        try {
            $result = $user->generateQrCode();
            $this->info('Debug result (raw): ' . var_export($result, true));
            $this->info('Debug result type: ' . gettype($result));
            
            if ($result) {
                $this->info('✓ QR Code generated successfully!');
                $this->info('Path: ' . $result);
                $this->info('Full Path: ' . storage_path('app/public/' . $result));
                $this->info('URL: ' . $user->getQrCodeUrl());

                // Extra debug: check the specific file path we expect
                // Check if file exists
                if ($user->hasQrCode()) {
                    $this->info('✓ QR Code file exists and is accessible');
                    $filePath = $user->getQrCodePath();
                    $fullPath = storage_path('app/public/' . $filePath);
                    if (file_exists($fullPath)) {
                        $fileSize = filesize($fullPath);
                        $this->info('File size: ' . number_format($fileSize) . ' bytes');
                    } else {
                        $this->error('✗ Expected QR file not found at ' . $fullPath);
                    }
                } else {
                    $this->error('✗ QR Code file does not exist!');
                }
            } else {
                $this->error('✗ QR Code generation failed (returned null)');
            }
        } catch (\Exception $e) {
            $this->error('✗ Exception occurred: ' . $e->getMessage());
            $this->error('Stack trace:');
            $this->line($e->getTraceAsString());
        }

        return 0;
    }
}
