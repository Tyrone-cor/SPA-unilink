<?php

namespace Database\Factories;

use App\Models\Post;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Post>
 */
class PostFactory extends Factory
{
    protected $model = Post::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(),
            'content' => fake()->paragraphs(2, true),
            'type' => 'general',
            'status' => 'published',
            'visibility' => 'public',
            'approval_status' => 'approved',
            'published_at' => now(),
        ];
    }

    public function announcement(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => 'announcement',
        ]);
    }

    public function event(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => 'event',
        ]);
    }
}
