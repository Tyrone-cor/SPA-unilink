<?php

namespace App\Events\Chat;

use App\Http\Resources\ChatParticipantResource;
use App\Models\ChatConversation;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Event for broadcasting participant changes to all group members
 * This includes the full participants list for real-time UI updates
 */
class ParticipantsUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public ChatConversation $conversation,
        public string $action = 'updated'
    ) {
        $this->conversation->load(['activeParticipants.user']);
    }

    /**
     * Broadcast to the conversation channel so all participants receive the update
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('chat.conversation.'.$this->conversation->id),
        ];
    }

    public function broadcastAs(): string
    {
        return 'participants.updated';
    }

    public function broadcastWith(): array
    {
        return [
            'conversation_id' => $this->conversation->id,
            'action' => $this->action,
            'participants' => ChatParticipantResource::collection($this->conversation->activeParticipants)->resolve(),
            'participants_count' => $this->conversation->activeParticipants->count(),
        ];
    }
}
