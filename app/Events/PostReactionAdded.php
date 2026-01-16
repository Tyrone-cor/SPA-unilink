<?php

namespace App\Events;

use App\Models\Post;
use App\Models\Reaction;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PostReactionAdded
{
    use Dispatchable, SerializesModels;

    /**
     * The user who reacted.
     */
    public User $user;

    /**
     * The post that was reacted to.
     */
    public Post $post;

    /**
     * The reaction that was added.
     */
    public Reaction $reaction;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, Post $post, Reaction $reaction)
    {
        $this->user = $user;
        $this->post = $post;
        $this->reaction = $reaction;
    }
}
