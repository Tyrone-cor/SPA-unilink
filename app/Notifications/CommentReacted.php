<?php

namespace App\Notifications;

use App\Models\Comment;
use App\Models\Reaction;
use App\Models\User;

class CommentReacted extends BaseNotification
{
    /**
     * The comment that was reacted to.
     */
    protected Comment $comment;

    /**
     * The reaction that was added.
     */
    protected Reaction $reaction;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Comment $comment, Reaction $reaction)
    {
        $this->actor = $actor;
        $this->comment = $comment;
        $this->reaction = $reaction;
    }

    public function getType(): string
    {
        return 'comment_reacted';
    }

    public function getMessage(): string
    {
        $reactionType = $this->reaction->type;

        return "{$this->actor->name} reacted {$reactionType} to your comment";
    }

    public function getUrl(): string
    {
        // Navigate to the post/share where the comment exists
        if ($this->comment->commentable_type === 'App\\Models\\Post') {
            $post = \App\Models\Post::find($this->comment->commentable_id);

            return route('posts.show', $post?->uuid ?? $this->comment->commentable_id);
        }

        // For share comments
        $post = \App\Models\Post::find($this->comment->commentable_id);

        return route('posts.show', $post?->uuid ?? $this->comment->commentable_id);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [
            'comment_id' => $this->comment->id,
            'comment_preview' => \Illuminate\Support\Str::limit($this->comment->content, 100),
            'reaction_id' => $this->reaction->id,
            'reaction_type' => $this->reaction->type,
            'commentable_type' => $this->comment->commentable_type,
            'commentable_id' => $this->comment->commentable_id,
        ];
    }
}
