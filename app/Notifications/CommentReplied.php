<?php

namespace App\Notifications;

use App\Models\Comment;
use App\Models\User;

class CommentReplied extends BaseNotification
{
    /**
     * The parent comment that was replied to.
     */
    protected Comment $parentComment;

    /**
     * The reply comment.
     */
    protected Comment $reply;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Comment $parentComment, Comment $reply)
    {
        $this->actor = $actor;
        $this->parentComment = $parentComment;
        $this->reply = $reply;
    }

    public function getType(): string
    {
        return 'comment_replied';
    }

    public function getMessage(): string
    {
        return "{$this->actor->name} replied to your comment";
    }

    public function getUrl(): string
    {
        // Navigate to the post/share where the comment exists
        if ($this->parentComment->commentable_type === 'App\\Models\\Share') {
            $share = \App\Models\Share::find($this->parentComment->commentable_id);

            return route('shares.show', $share?->uuid ?? $this->parentComment->commentable_id);
        }

        if ($this->parentComment->commentable_type === 'App\\Models\\Post') {
            $post = \App\Models\Post::find($this->parentComment->commentable_id);

            return route('posts.show', $post?->uuid ?? $this->parentComment->commentable_id);
        }

        $post = \App\Models\Post::find($this->parentComment->commentable_id);

        return route('posts.show', $post?->uuid ?? $this->parentComment->commentable_id);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        $data = [
            'parent_comment_id' => $this->parentComment->id,
            'parent_comment_preview' => \Illuminate\Support\Str::limit($this->parentComment->content, 100),
            'reply_id' => $this->reply->id,
            'reply_preview' => \Illuminate\Support\Str::limit($this->reply->content, 100),
            'commentable_type' => $this->parentComment->commentable_type,
            'commentable_id' => $this->parentComment->commentable_id,
            'post_id' => $this->parentComment->commentable_id,
        ];

        // Add share UUID if this is a share comment
        if ($this->parentComment->commentable_type === 'App\\Models\\Share') {
            $share = \App\Models\Share::find($this->parentComment->commentable_id);
            if ($share) {
                $data['share_uuid'] = $share->uuid;
            }
        }

        return $data;
    }
}
