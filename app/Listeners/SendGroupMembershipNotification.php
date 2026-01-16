<?php

namespace App\Listeners;

use App\Events\GroupMembershipCreated;
use App\Notifications\GroupMemberJoined;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendGroupMembershipNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(GroupMembershipCreated $event): void
    {
        // Notify group admins about new member
        $admins = $event->group->members()
            ->wherePivotIn('role', ['admin', 'moderator'])
            ->wherePivot('status', 'active')
            ->get();

        foreach ($admins as $admin) {
            // Don't notify if the joining user is the admin
            if ($admin->id === $event->user->id) {
                continue;
            }

            // Check if admin wants this type of notification
            if (! $admin->wantsNotification('group_membership')) {
                continue;
            }

            $admin->notify(
                new GroupMemberJoined($event->user, $event->group)
            );
        }
    }
}
