<?php

namespace Database\Factories;

use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\ChatMessage>
 */
class ChatMessageFactory extends Factory
{
    protected $model = ChatMessage::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'conversation_id' => ChatConversation::factory(),
            'user_id' => User::factory(),
            'content' => fake()->sentence(),
            'type' => 'text',
            'reply_to_id' => null,
            'metadata' => null,
            'is_edited' => false,
            'edited_at' => null,
        ];
    }

    /**
     * Indicate that the message is a system message.
     */
    public function system(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => 'system',
            'user_id' => null,
        ]);
    }

    /**
     * Indicate that the message is edited.
     */
    public function edited(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_edited' => true,
            'edited_at' => now(),
        ]);
    }

    /**
     * Indicate that the message has attachments.
     */
    public function withAttachment(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => 'mixed',
        ]);
    }
}
