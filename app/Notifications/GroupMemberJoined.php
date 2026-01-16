<?php

namespace App\Notifications;

use App\Models\Group;
use App\Models\User;

class GroupMemberJoined extends BaseNotification
{
    /**
     * The group that was joined.
     */
    protected Group $group;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, Group $group)
    {
        $this->actor = $actor;
        $this->group = $group;
    }

    public function getType(): string
    {
        return 'group_member_joined';
    }

    public function getMessage(): string
    {
        return "{$this->actor->name} joined {$this->group->name}";
    }

    public function getUrl(): string
    {
        return route('groups.show', $this->group->id);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [
            'group_id' => $this->group->id,
            'group_name' => $this->group->name,
        ];
    }
}
