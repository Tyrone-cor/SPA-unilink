<?php

namespace App\Events;

use App\Models\Comment;
use App\Models\Share;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ShareCommentAdded
{
    use Dispatchable, SerializesModels;

    /**
     * The user who commented.
     */
    public User $user;

    /**
     * The share that was commented on.
     */
    public Share $share;

    /**
     * The comment that was added.
     */
    public Comment $comment;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, Share $share, Comment $comment)
    {
        $this->user = $user;
        $this->share = $share;
        $this->comment = $comment;
    }
}
