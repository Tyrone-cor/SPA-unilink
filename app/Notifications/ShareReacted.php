<?php

namespace App\Notifications;

use App\Models\Reaction;
use App\Models\Share;
use App\Models\User;

class ShareReacted extends BaseNotification
{
    /**
     * The share that was reacted to.
     */
    protected Share $share;

    /**
     * The reaction that was added.
     */
    protected Reaction $reaction;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Share $share, Reaction $reaction)
    {
        $this->actor = $actor;
        $this->share = $share;
        $this->reaction = $reaction;
    }

    public function getType(): string
    {
        return 'share_reacted';
    }

    public function getMessage(): string
    {
        $reactionType = $this->reaction->type;

        return "{$this->actor->name} reacted {$reactionType} to your shared post";
    }

    public function getUrl(): string
    {
        $post = \App\Models\Post::find($this->share->post_id);

        return route('posts.show', $post?->uuid ?? $this->share->post_id);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [
            'share_id' => $this->share->id,
            'post_id' => $this->share->post_id,
            'reaction_id' => $this->reaction->id,
            'reaction_type' => $this->reaction->type,
        ];
    }
}
