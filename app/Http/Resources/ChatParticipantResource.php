<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class ChatParticipantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $avatarUrl = $this->user->avatar ? Storage::disk('public')->url($this->user->avatar) : null;

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'user' => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'avatar' => $this->user->avatar,
                'avatar_url' => $avatarUrl,
                'username' => $this->user->username ?? null,
            ],
            'role' => $this->role,
            'is_admin' => $this->isAdmin(),
            'is_owner' => $this->isOwner(),
            'last_read_at' => $this->last_read_at?->toISOString(),
            'muted_until' => $this->muted_until?->toISOString(),
            'is_muted' => $this->isMuted(),
            'notifications_enabled' => $this->notifications_enabled,
            'joined_at' => $this->joined_at?->toISOString(),
        ];
    }
}
