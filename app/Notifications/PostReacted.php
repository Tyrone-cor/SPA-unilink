<?php

namespace App\Notifications;

use App\Models\Post;
use App\Models\Reaction;
use App\Models\User;

class PostReacted extends BaseNotification
{
    /**
     * The post that was reacted to.
     */
    protected Post $post;

    /**
     * The reaction that was added.
     */
    protected Reaction $reaction;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Post $post, Reaction $reaction)
    {
        $this->actor = $actor;
        $this->post = $post;
        $this->reaction = $reaction;
    }

    public function getType(): string
    {
        return 'post_reacted';
    }

    public function getMessage(): string
    {
        $reactionType = $this->reaction->type;

        return "{$this->actor->name} reacted {$reactionType} to your post";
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
            'reaction_id' => $this->reaction->id,
            'reaction_type' => $this->reaction->type,
        ];
    }
}
