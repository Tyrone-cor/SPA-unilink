<?php

namespace App\Listeners;

use App\Events\ShareCommentAdded;
use App\Notifications\ShareCommented;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendShareCommentNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(ShareCommentAdded $event): void
    {
        // Don't notify if user commented on their own share
        if ($event->user->id === $event->share->user_id) {
            return;
        }

        // Check if share owner wants this type of notification
        if (! $event->share->user->wantsNotification('share_comments')) {
            return;
        }

        // Check for duplicate notification using comment_id (unique per comment)
        $existingNotification = $event->share->user->notifications()
            ->where('type', ShareCommented::class)
            ->whereJsonContains('data->comment_id', $event->comment->id)
            ->exists();

        if ($existingNotification) {
            return;
        }

        // Send the notification
        $event->share->user->notify(
            new ShareCommented($event->user, $event->share, $event->comment)
        );
    }
}
