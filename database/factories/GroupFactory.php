<?php

namespace Database\Factories;

use App\Models\Group;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Group>
 */
class GroupFactory extends Factory
{
    protected $model = Group::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = fake()->unique()->words(rand(2, 4), true);

        return [
            'name' => ucwords($name),
            'slug' => Str::slug($name),
            'description' => fake()->paragraph(),
            'logo' => null,
            'cover_image' => null,
            'visibility' => 'public',
            'post_approval' => 'none',
            'allow_file_sharing' => true,
            'allowed_file_types' => ['pdf', 'doc', 'docx', 'jpg', 'png'],
            'max_file_size_mb' => 10,
            'status' => 'active',
            'created_by' => User::factory(),
            'organization_id' => null,
            'school_id' => null,
            'campus_id' => null,
        ];
    }

    /**
     * Indicate that the group is private.
     */
    public function private(): static
    {
        return $this->state(fn (array $attributes) => [
            'visibility' => 'private',
        ]);
    }

    /**
     * Indicate that the group requires post approval.
     */
    public function requiresApproval(): static
    {
        return $this->state(fn (array $attributes) => [
            'post_approval' => 'required',
        ]);
    }

    /**
     * Indicate that the group is inactive.
     */
    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'inactive',
        ]);
    }

    /**
     * Set the creator of the group.
     */
    public function createdBy(User $user): static
    {
        return $this->state(fn (array $attributes) => [
            'created_by' => $user->id,
        ]);
    }
}
