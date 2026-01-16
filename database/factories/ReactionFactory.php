<?php

namespace Database\Factories;

use App\Models\Post;
use App\Models\Reaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Reaction>
 */
class ReactionFactory extends Factory
{
    protected $model = Reaction::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'reactable_type' => Post::class,
            'reactable_id' => Post::factory(),
            'type' => fake()->randomElement(['like', 'love', 'haha', 'wow', 'sad', 'angry']),
        ];
    }

    public function like(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => 'like',
        ]);
    }

    public function love(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => 'love',
        ]);
    }
}
