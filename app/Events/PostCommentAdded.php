<?php

namespace App\Events;

use App\Models\Comment;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PostCommentAdded
{
    use Dispatchable, SerializesModels;

    /**
     * The user who commented.
     */
    public User $user;

    /**
     * The post that was commented on.
     */
    public Post $post;

    /**
     * The comment that was added.
     */
    public Comment $comment;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, Post $post, Comment $comment)
    {
        $this->user = $user;
        $this->post = $post;
        $this->comment = $comment;
    }
}
