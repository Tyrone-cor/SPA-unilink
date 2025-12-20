<?php

namespace Database\Factories;

use App\Models\Post;
use App\Models\Share;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Share>
 */
class ShareFactory extends Factory
{
    /**
     * The name of the factory's corresponding model.
     */
    protected $model = Share::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'post_id' => Post::factory(),
            'message' => fake()->optional()->sentence(),
            'share_type' => fake()->randomElement(['direct', 'facebook', 'twitter', 'linkedin', 'copy_link']),
            'privacy_scope' => fake()->randomElement(['public', 'friends', 'only_me', 'custom']),
            'visibility' => fake()->randomElement([
                'public',
                'private',
                'connections_only',
                'same_school_only',
                'same_campus_only',
                'organization_only',
                'officers_only',
                'group_members_only',
            ]),
        ];
    }

    /**
     * Indicate that the share is a direct timeline share.
     */
    public function direct(): static
    {
        return $this->state(fn (array $attributes) => [
            'share_type' => 'direct',
        ]);
    }

    /**
     * Indicate that the share is public.
     */
    public function public(): static
    {
        return $this->state(fn (array $attributes) => [
            'privacy_scope' => 'public',
            'visibility' => 'public',
        ]);
    }

    /**
     * Indicate that the share is for friends/connections only.
     */
    public function friendsOnly(): static
    {
        return $this->state(fn (array $attributes) => [
            'privacy_scope' => 'friends',
            'visibility' => 'connections_only',
        ]);
    }

    /**
     * Indicate that the share is private.
     */
    public function private(): static
    {
        return $this->state(fn (array $attributes) => [
            'privacy_scope' => 'only_me',
            'visibility' => 'private',
        ]);
    }
}
