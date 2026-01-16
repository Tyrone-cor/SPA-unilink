<?php

namespace App\Listeners;

use App\Events\OrganizationMembershipCreated;
use App\Notifications\OrganizationMemberJoined;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendOrganizationMembershipNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(OrganizationMembershipCreated $event): void
    {
        // Notify organization officers about new member
        $officers = $event->organization->members()
            ->wherePivotIn('role', ['president', 'vice_president', 'secretary', 'treasurer', 'officer'])
            ->wherePivot('status', 'active')
            ->get();

        foreach ($officers as $officer) {
            // Don't notify if the joining user is the officer
            if ($officer->id === $event->user->id) {
                continue;
            }

            // Check if officer wants this type of notification
            if (! $officer->wantsNotification('organization_membership')) {
                continue;
            }

            $officer->notify(
                new OrganizationMemberJoined($event->user, $event->organization)
            );
        }
    }
}
