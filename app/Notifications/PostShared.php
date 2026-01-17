<?php

namespace App\Notifications;

use App\Models\Post;
use App\Models\Share;
use App\Models\User;

class PostShared extends BaseNotification
{
    /**
     * The post that was shared.
     */
    protected Post $post;

    /**
     * The share instance.
     */
    protected Share $share;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Post $post, Share $share)
    {
        $this->actor = $actor;
        $this->post = $post;
        $this->share = $share;
    }

    public function getType(): string
    {
        return 'post_shared';
    }

    public function getMessage(): string
    {
        return "{$this->actor->name} shared your post";
    }

    public function getUrl(): string
    {
        return route('posts.show', $this->post->uuid);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [
            'post_id' => $this->post->id,
            'post_title' => $this->post->title,
            'share_id' => $this->share->id,
            'share_comment' => $this->share->comment ? \Illuminate\Support\Str::limit($this->share->comment, 100) : null,
        ];
    }
}
