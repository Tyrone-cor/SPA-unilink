<?php

namespace App\Events;

use App\Models\Comment;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommentReplyAdded
{
    use Dispatchable, SerializesModels;

    /**
     * The user who replied.
     */
    public User $user;

    /**
     * The parent comment that was replied to.
     */
    public Comment $parentComment;

    /**
     * The reply comment.
     */
    public Comment $reply;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, Comment $parentComment, Comment $reply)
    {
        $this->user = $user;
        $this->parentComment = $parentComment;
        $this->reply = $reply;
    }
}
