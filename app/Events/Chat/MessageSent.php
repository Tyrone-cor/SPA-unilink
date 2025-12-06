<?php

namespace App\Events\Chat;

use App\Http\Resources\ChatMessageResource;
use App\Models\ChatMessage;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MessageSent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    private array $participantUserIds = [];

    public function __construct(public ChatMessage $message)
    {
        $this->message->load(['user', 'attachments', 'replyTo.user', 'conversation.activeParticipants']);

        // Cache participant user IDs for broadcasting to their user channels
        $this->participantUserIds = $this->message->conversation->activeParticipants
            ->pluck('user_id')
            ->toArray();
    }

    public function broadcastOn(): array
    {
        $channels = [
            // Broadcast to the conversation channel (for users viewing this conversation)
            new PrivateChannel('chat.conversation.'.$this->message->conversation_id),
        ];

        // Also broadcast to each participant's user channel (for sidebar updates)
        foreach ($this->participantUserIds as $userId) {
            $channels[] = new PrivateChannel('chat.user.'.$userId);
        }

        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'message.sent';
    }

    public function broadcastWith(): array
    {
        return [
            'message' => new ChatMessageResource($this->message),
            'conversation_id' => $this->message->conversation_id,
        ];
    }
}
