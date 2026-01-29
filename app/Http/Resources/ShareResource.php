<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ShareResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'message' => $this->message,
            'share_type' => $this->share_type,
            'privacy_scope' => $this->privacy_scope,
            'visibility' => $this->visibility,
            'created_at' => optional($this->created_at)->toISOString(),
            'user' => $this->whenLoaded('user', function () {
                return [
                    'id' => $this->user->id,
                    'name' => $this->user->name,
                    'username' => $this->user->username,
                ];
            }),
            'post' => $this->whenLoaded('post', function () {
                return PostResource::make($this->post);
            }),
            'counts' => [
                'comments' => $this->comments_count ?? 0,
                'reactions' => $this->reactions_count ?? 0,
            ],
            'current_user_reaction' => $this->reactions->first()?->type,
            'reaction_counts' => [
                'like' => $this->likes_count ?? 0,
                'love' => $this->loves_count ?? 0,
                'haha' => $this->hahas_count ?? 0,
                'wow' => $this->wows_count ?? 0,
                'sad' => $this->sads_count ?? 0,
                'angry' => $this->angrys_count ?? 0,
            ],
        ];
    }
}
