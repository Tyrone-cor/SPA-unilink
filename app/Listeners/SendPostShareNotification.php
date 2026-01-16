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
