<?php

namespace App\Events;

use App\Models\Comment;
use App\Models\Reaction;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommentReactionAdded
{
    use Dispatchable, SerializesModels;

    /**
     * The user who reacted.
     */
    public User $user;

    /**
     * The comment that was reacted to.
     */
    public Comment $comment;

    /**
     * The reaction that was added.
     */
    public Reaction $reaction;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, Comment $comment, Reaction $reaction)
    {
        $this->user = $user;
        $this->comment = $comment;
        $this->reaction = $reaction;
    }
}
