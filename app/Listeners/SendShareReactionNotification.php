<?php

namespace App\Listeners;

use App\Events\ShareReactionAdded;
use App\Notifications\ShareReacted;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendShareReactionNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(ShareReactionAdded $event): void
    {
        // Don't notify if user reacted to their own share
        if ($event->user->id === $event->share->user_id) {
            return;
        }

        // Check if share owner wants this type of notification
        if (! $event->share->user->wantsNotification('share_reactions')) {
            return;
        }

        // Check for duplicate notification using reaction_id (unique per reaction)
        $existingNotification = $event->share->user->notifications()
            ->where('type', ShareReacted::class)
            ->whereJsonContains('data->reaction_id', $event->reaction->id)
            ->exists();

        if ($existingNotification) {
            return;
        }

        // Send the notification
        $event->share->user->notify(
            new ShareReacted($event->user, $event->share, $event->reaction)
        );
    }
}
