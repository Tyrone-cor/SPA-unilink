<?php

namespace Database\Seeders;

use App\Models\Post;
use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        $user = User::firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => 'password',
                'email_verified_at' => now(),
            ]
        );

        Post::create([
            'title' => 'Test Post',
            'content' => 'This is a test post for reactions.',
            'user_id' => $user->id,
            'status' => 'published',
            'visibility' => 'public',
            'approval_status' => 'approved',
            'published_at' => now(),
        ]);
    }
}
