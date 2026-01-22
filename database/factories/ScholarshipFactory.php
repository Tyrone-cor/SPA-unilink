<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Scholarship>
 */
class ScholarshipFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(5),
            'description' => fake()->paragraph(3),
            'amount' => fake()->randomFloat(2, 5000, 50000),
            'provider' => fake()->company(),
            'requirements' => fake()->paragraph(2),
            'application_process' => fake()->paragraph(3),
            'application_url' => fake()->url(),
            'deadline' => fake()->dateTimeBetween('now', '+6 months'),
            'eligibility_criteria' => [
                fake()->sentence(),
                fake()->sentence(),
                fake()->sentence(),
            ],
            'required_documents' => [
                'Transcript of Records',
                'Certificate of Enrollment',
                'Recommendation Letter',
            ],
            'status' => 'active',
            'created_by' => User::factory(),
        ];
    }
}
