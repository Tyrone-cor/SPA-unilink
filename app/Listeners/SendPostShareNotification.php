<?php

namespace App\Listeners;

use App\Events\PostSharedEvent;
use App\Notifications\PostShared;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendPostShareNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(PostSharedEvent $event): void
    {
        // Handle scholarship shares
        if ($event->scholarship) {
            // Don't notify if user shared their own scholarship
            if ($event->scholarship->created_by && $event->user->id === $event->scholarship->created_by) {
                return;
            }

            // Check if scholarship creator wants notifications
            if ($event->scholarship->creator && ! $event->scholarship->creator->wantsNotification('post_shares')) {
                return;
            }

            // Send the notification to scholarship creator
            if ($event->scholarship->creator) {
                $event->scholarship->creator->notify(
                    new PostShared($event->user, null, $event->share, $event->scholarship)
                );
            }

            return;
        }

        // Handle post shares
        if (! $event->post) {
            return;
        }

        // Don't notify if user shared their own post
        if ($event->user->id === $event->post->user_id) {
            return;
        }

        // Check if post owner wants this type of notification
        if (! $event->post->user->wantsNotification('post_shares')) {
            return;
        }

        // Send the notification
        $event->post->user->notify(
            new PostShared($event->user, $event->post, $event->share)
        );
    }
}
