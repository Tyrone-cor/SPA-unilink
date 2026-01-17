<?php

namespace App\Notifications;

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;

class PostCommented extends BaseNotification
{
    /**
     * The post that was commented on.
     */
    protected Post $post;

    /**
     * The comment that was added.
     */
    protected Comment $comment;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Post $post, Comment $comment)
    {
        $this->actor = $actor;
        $this->post = $post;
        $this->comment = $comment;
    }

    public function getType(): string
    {
        return 'post_commented';
    }

    public function getMessage(): string
    {
        return "{$this->actor->name} commented on your post";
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
            'comment_id' => $this->comment->id,
            'comment_preview' => \Illuminate\Support\Str::limit($this->comment->content, 100),
        ];
    }
}
