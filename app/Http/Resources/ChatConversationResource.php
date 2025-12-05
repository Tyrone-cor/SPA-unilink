<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class ChatConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $isGroup = $this->isGroup();

        // Get avatar - either from group or from other participant
        $avatar = $isGroup ? $this->avatar : $this->getOtherParticipant($user->id)?->user?->avatar;
        $avatarUrl = $avatar ? Storage::disk('public')->url($avatar) : null;

        // Get current user's participant info
        $currentUserParticipant = $this->activeParticipants->firstWhere('user_id', $user->id);

        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'type' => $this->type,
            'name' => $isGroup ? $this->name : $this->getOtherParticipant($user->id)?->user?->name,
            'avatar' => $avatar,
            'avatar_url' => $avatarUrl,
            'description' => $this->when($isGroup, $this->description),
            'created_by' => $this->created_by,
            'is_group' => $isGroup,
            'is_admin' => $this->isAdmin($user->id),
            'is_owner' => $this->isOwner($user->id),
            'is_muted' => $currentUserParticipant?->isMuted() ?? false,
            'current_user_role' => $currentUserParticipant?->role,
            'participants' => ChatParticipantResource::collection($this->whenLoaded('activeParticipants')),
            'participants_count' => $this->activeParticipants->count(),
            'latest_message' => new ChatMessageResource($this->whenLoaded('latestMessage')),
            'unread_count' => $this->getUnreadCount($user->id),
            'last_message_at' => $this->last_message_at?->toISOString(),
            'created_at' => $this->created_at->toISOString(),
            'updated_at' => $this->updated_at->toISOString(),
        ];
    }
}
