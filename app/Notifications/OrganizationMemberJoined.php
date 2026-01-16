<?php

namespace App\Notifications;

use App\Models\Organization;
use App\Models\User;

class OrganizationMemberJoined extends BaseNotification
{
    /**
     * The organization that was joined.
     */
    protected Organization $organization;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Organization $organization)
    {
        $this->actor = $actor;
        $this->organization = $organization;
    }

    public function getType(): string
    {
        return 'organization_member_joined';
    }

    public function getMessage(): string
    {
        return "{$this->actor->name} joined {$this->organization->name}";
    }

    public function getUrl(): string
    {
        return route('organizations.show', $this->organization->id);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [
            'organization_id' => $this->organization->id,
            'organization_name' => $this->organization->name,
        ];
    }
}
