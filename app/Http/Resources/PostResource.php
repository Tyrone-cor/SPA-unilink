<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class PostResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'title' => $this->title,
            'content' => $this->content,
            'type' => $this->type,
            'visibility' => $this->visibility,
            'status' => $this->status,
            'is_pinned' => $this->is_pinned,
            'published_at' => optional($this->published_at)->toISOString(),
            'group_id' => $this->group_id,
            'organization_id' => $this->organization_id,
            'images' => collect($this->images ?? [])
                ->map(fn ($path) => $path ? Storage::disk('public')->url($path) : null)
                ->filter()
                ->values()
                ->all(),
            'raw_images' => $this->images ?? [],
            'attachments' => $this->attachments ?? [],
            'facebook_embed_url' => $this->facebook_embed_url,
            'user' => $this->whenLoaded('user', function () {
                return [
                    'id' => $this->user->id,
                    'name' => $this->user->name,
                    'username' => $this->user->username,
                    'avatar' => $this->user->avatar ? Storage::disk('public')->url($this->user->avatar) : null,
                ];
            }),
            'organization' => $this->whenLoaded('organization', function () {
                return [
                    'id' => $this->organization->id,
                    'name' => $this->organization->name,
                    'slug' => $this->organization->slug,
                    'logo' => $this->organization->logo ? Storage::disk('public')->url($this->organization->logo) : null,
                ];
            }),
            'group' => $this->whenLoaded('group', function () {
                return [
                    'id' => $this->group->id,
                    'name' => $this->group->name,
                    'slug' => $this->group->slug,
                    'logo' => $this->group->logo ? Storage::disk('public')->url($this->group->logo) : null,
                ];
            }),
            'post_method' => $this->whenLoaded('postMethod', function () {
                return [
                    'id' => $this->postMethod->id,
                    'name' => $this->postMethod->name,
                    'slug' => $this->postMethod->slug,
                ];
            }),
            'tags' => $this->whenLoaded('tags', function () {
                return $this->tags->map(function ($tag) {
                    return [
                        'id' => $tag->id,
                        'name' => $tag->name,
                        'slug' => $tag->slug,
                        'color' => $tag->color,
                    ];
                })->all();
            }),
            'files' => $this->whenLoaded('fileAttachments', function () {
                return $this->fileAttachments->map(function ($attachment) {
                    return [
                        'id' => $attachment->id,
                        'name' => $attachment->original_filename,
                        'url' => $attachment->url,
                        'size' => $attachment->formatted_size,
                        'file_size' => $attachment->file_size,
                        'type' => $attachment->file_type,
                    ];
                })->all();
            }),
            'counts' => [
                'comments' => $this->comments_count ?? 0,
                'reactions' => $this->reactions_count ?? 0,
                'shares' => $this->shares_count ?? 0,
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
