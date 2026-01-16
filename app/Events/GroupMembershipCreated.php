<?php

namespace App\Events;

use App\Models\Group;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class GroupMembershipCreated
{
    use Dispatchable, SerializesModels;

    /**
     * The user who joined.
     */
    public User $user;

    /**
     * The group that was joined.
     */
    public Group $group;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, Group $group)
    {
        $this->user = $user;
        $this->group = $group;
    }
}
