<?php

namespace App\Events\Chat;

use App\Models\ChatConversation;
use App\Models\User;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

class ConversationUpdated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    private array $participantData = [];

    public function __construct(
        public ChatConversation $conversation,
        public string $action = 'updated'
    ) {
        $this->conversation->load(['activeParticipants.user', 'latestMessage.user', 'latestMessage.attachments']);

        // Pre-calculate per-user data for each participant
        foreach ($this->conversation->activeParticipants as $participant) {
            $userId = $participant->user_id;
            $this->participantData[$userId] = $this->buildConversationDataForUser($userId);
        }
    }

    /**
     * Build conversation data specifically for a given user
     * Note: This is a lightweight version for sidebar updates only
     */
    private function buildConversationDataForUser(int $userId): array
    {
        $conversation = $this->conversation;
        $isGroup = $conversation->isGroup();

        // Get the other participant for private chats
        $otherParticipant = $isGroup ? null : $conversation->getOtherParticipant($userId);

        // Determine avatar
        $avatar = $isGroup ? $conversation->avatar : $otherParticipant?->user?->avatar;
        $avatarUrl = $avatar ? Storage::disk('public')->url($avatar) : null;

        // Determine display name
        $name = $isGroup ? $conversation->name : $otherParticipant?->user?->name;

        // Calculate unread count for THIS specific user
        $unreadCount = $conversation->getUnreadCount($userId);

        // Build latest message data (minimal for sidebar)
        $latestMessage = null;
        if ($conversation->latestMessage) {
            $msg = $conversation->latestMessage;

            // Build attachments array for sidebar preview
            $attachments = [];
            if ($msg->attachments && $msg->attachments->count() > 0) {
                foreach ($msg->attachments as $attachment) {
                    $attachments[] = [
                        'id' => $attachment->id,
                        'file_type' => $attachment->file_type,
                        'filename' => $attachment->filename,
                    ];
                }
            }

            $latestMessage = [
                'id' => $msg->id,
                'conversation_id' => $msg->conversation_id,
                'user_id' => $msg->user_id,
                'user' => $msg->user ? [
                    'id' => $msg->user->id,
                    'name' => $msg->user->name,
                    'avatar' => $msg->user->avatar,
                ] : null,
                'content' => $msg->content,
                'type' => $msg->type,
                'attachments' => $attachments,
                'metadata' => $msg->metadata,
                'created_at' => $msg->created_at->toISOString(),
            ];
        }

        // Get current user's role
        $currentUserParticipant = $conversation->activeParticipants->firstWhere('user_id', $userId);
        $currentUserRole = $currentUserParticipant?->role;

        // Return lightweight data for sidebar (no full participants list)
        return [
            'id' => $conversation->id,
            'uuid' => $conversation->uuid,
            'type' => $conversation->type,
            'name' => $name,
            'avatar' => $avatar,
            'avatar_url' => $avatarUrl,
            'description' => $isGroup ? $conversation->description : null,
            'created_by' => $conversation->created_by,
            'is_group' => $isGroup,
            'is_admin' => $conversation->isAdmin($userId),
            'is_owner' => $conversation->isOwner($userId),
            'current_user_role' => $currentUserRole,
            'participants' => [], // Empty for sidebar updates - full list fetched when conversation is opened
            'participants_count' => $conversation->activeParticipants->count(),
            'latest_message' => $latestMessage,
            'unread_count' => $unreadCount,
            'last_message_at' => $conversation->last_message_at?->toISOString(),
            'created_at' => $conversation->created_at->toISOString(),
            'updated_at' => $conversation->updated_at->toISOString(),
        ];
    }

    /**
     * Broadcast to each participant's personal user channel
     * so their sidebar can update in real-time
     */
    public function broadcastOn(): array
    {
        $channels = [];

        // Broadcast to all active participants' user channels
        foreach ($this->conversation->activeParticipants as $participant) {
            $channels[] = new PrivateChannel('chat.user.'.$participant->user_id);
        }

        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'conversation.updated';
    }

    /**
     * Get the data to broadcast - customized per channel/user
     * Note: Laravel calls this once, so we include data for all users
     * and the frontend filters based on current user
     */
    public function broadcastWith(): array
    {
        // Include participant-specific data keyed by user ID
        return [
            'conversation_id' => $this->conversation->id,
            'action' => $this->action,
            'participant_data' => $this->participantData,
        ];
    }
}
