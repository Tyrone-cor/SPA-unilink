<?php

namespace App\Notifications;

use App\Models\Comment;
use App\Models\Share;
use App\Models\User;

class ShareCommented extends BaseNotification
{
    /**
     * The share that was commented on.
     */
    protected Share $share;

    /**
     * The comment that was added.
     */
    protected Comment $comment;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Share $share, Comment $comment)
    {
        $this->actor = $actor;
        $this->share = $share;
        $this->comment = $comment;
    }

    public function getType(): string
    {
        return 'share_commented';
    }

    public function getMessage(): string
    {
        // Check if this is a scholarship share
        if ($this->share->scholarship_id) {
            return "{$this->actor->name} commented on your shared scholarship";
        }

        return "{$this->actor->name} commented on your shared post";
    }

    public function getUrl(): string
    {
        // Check if this is a scholarship share
        if ($this->share->scholarship_id) {
            $scholarship = \App\Models\Scholarship::find($this->share->scholarship_id);

            return route('scholarships.show', $scholarship?->slug ?? $this->share->scholarship_id);
        }

        $post = \App\Models\Post::find($this->share->post_id);

        return route('posts.show', $post?->uuid ?? $this->share->post_id);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        $data = [
            'share_id' => $this->share->id,
            'comment_id' => $this->comment->id,
            'comment_preview' => \Illuminate\Support\Str::limit($this->comment->content, 100),
        ];

        // Include appropriate ID based on share type
        if ($this->share->scholarship_id) {
            $data['scholarship_id'] = $this->share->scholarship_id;
        } else {
            $data['post_id'] = $this->share->post_id;
        }

        return $data;
    }
}
