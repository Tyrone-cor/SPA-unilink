<?php

namespace App\Events\Chat;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ConversationDeleted implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int $conversationId,
        public array $participantUserIds,
        public ?int $deletedByUserId = null,
        public ?string $conversationName = null
    ) {}

    public function broadcastOn(): array
    {
        // Broadcast to each participant's personal channel
        return collect($this->participantUserIds)
            ->map(fn (int $userId) => new PrivateChannel('chat.user.'.$userId))
            ->all();
    }

    public function broadcastAs(): string
    {
        return 'conversation.deleted';
    }

    public function broadcastWith(): array
    {
        return [
            'conversation_id' => $this->conversationId,
            'deleted_by_user_id' => $this->deletedByUserId,
            'conversation_name' => $this->conversationName,
        ];
    }
}
