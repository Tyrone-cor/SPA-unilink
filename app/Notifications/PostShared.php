<?php

namespace App\Notifications;

use App\Models\Post;
use App\Models\Scholarship;
use App\Models\Share;
use App\Models\User;

class PostShared extends BaseNotification
{
    /**
     * The post that was shared (null for scholarship shares).
     */
    protected ?Post $post;

    /**
     * The share instance.
     */
    protected Share $share;

    /**
     * The scholarship that was shared (null for post shares).
     */
    protected ?Scholarship $scholarship;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, ?Post $post, Share $share, ?Scholarship $scholarship = null)
    {
        $this->actor = $actor;
        $this->post = $post;
        $this->share = $share;
        $this->scholarship = $scholarship;
    }

    public function getType(): string
    {
        return $this->scholarship ? 'scholarship_shared' : 'post_shared';
    }

    public function getMessage(): string
    {
        if ($this->scholarship) {
            return "{$this->actor->name} shared your scholarship";
        }

        return "{$this->actor->name} shared your post";
    }

    public function getUrl(): string
    {
        if ($this->scholarship) {
            return route('scholarships.show', $this->scholarship->slug);
        }

        // Redirect to the share page instead of the original post
        return route('shares.show', $this->share->uuid);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        if ($this->scholarship) {
            return [
                'scholarship_id' => $this->scholarship->id,
                'scholarship_slug' => $this->scholarship->slug,
                'scholarship_title' => $this->scholarship->title,
                'share_id' => $this->share->id,
                'share_message' => $this->share->message ? \Illuminate\Support\Str::limit($this->share->message, 100) : null,
            ];
        }

        return [
            'post_id' => $this->post->id,
            'post_title' => $this->post->title,
            'share_id' => $this->share->id,
            'share_uuid' => $this->share->uuid,
            'share_comment' => $this->share->comment ? \Illuminate\Support\Str::limit($this->share->comment, 100) : null,
        ];
    }
}
