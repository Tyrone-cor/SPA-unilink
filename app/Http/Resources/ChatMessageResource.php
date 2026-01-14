<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class ChatMessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $avatarUrl = $this->user?->avatar ? Storage::disk('public')->url($this->user->avatar) : null;

        return [
            'id' => $this->id,
            'conversation_id' => $this->conversation_id,
            'user_id' => $this->user_id,
            'user' => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'avatar' => $this->user->avatar,
                'avatar_url' => $avatarUrl,
            ],
            'content' => $this->content,
            'type' => $this->type,
            'reply_to_id' => $this->reply_to_id,
            'reply_to' => $this->when($this->relationLoaded('replyTo') && $this->replyTo, fn () => [
                'id' => $this->replyTo->id,
                'content' => $this->replyTo->content,
                'user' => [
                    'id' => $this->replyTo->user->id,
                    'name' => $this->replyTo->user->name,
                ],
            ]),
            'attachments' => ChatAttachmentResource::collection(
                $this->whenLoaded('attachments', function () {
                    return $this->attachments->filter(fn ($attachment) => $attachment->url !== null);
                })
            ),
            'metadata' => $this->metadata,
            'is_edited' => $this->is_edited,
            'edited_at' => $this->edited_at?->toISOString(),
            'deleted_at' => $this->deleted_at?->toISOString(),
            'is_own_message' => $this->user_id === $request->user()?->id,
            'created_at' => $this->created_at->toISOString(),
            'updated_at' => $this->updated_at->toISOString(),
        ];
    }
}
