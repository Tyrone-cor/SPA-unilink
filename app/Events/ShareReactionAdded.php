<?php

namespace App\Events;

use App\Models\Reaction;
use App\Models\Share;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ShareReactionAdded
{
    use Dispatchable, SerializesModels;

    /**
     * The user who reacted.
     */
    public User $user;

    /**
     * The share that was reacted to.
     */
    public Share $share;

    /**
     * The reaction that was added.
     */
    public Reaction $reaction;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, Share $share, Reaction $reaction)
    {
        $this->user = $user;
        $this->share = $share;
        $this->reaction = $reaction;
    }
}
