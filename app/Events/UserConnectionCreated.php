<?php

namespace App\Events;

use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class UserConnectionCreated
{
    use Dispatchable, SerializesModels;

    /**
     * The user who connected (follower).
     */
    public User $connector;

    /**
     * The user who was connected with (followed).
     */
    public User $connected;

    /**
     * Create a new event instance.
     */
    public function __construct(User $connector, User $connected)
    {
        $this->connector = $connector;
        $this->connected = $connected;
    }
}
