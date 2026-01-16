<?php

namespace App\Events;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class OrganizationMembershipCreated
{
    use Dispatchable, SerializesModels;

    /**
     * The user who joined.
     */
    public User $user;

    /**
     * The organization that was joined.
     */
    public Organization $organization;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, Organization $organization)
    {
        $this->user = $user;
        $this->organization = $organization;
    }
}
