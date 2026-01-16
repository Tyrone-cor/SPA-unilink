<?php

namespace App\Listeners;

use App\Events\PostReactionAdded;
use App\Notifications\PostReacted;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendPostReactionNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(PostReactionAdded $event): void
    {
        // Don't notify if user reacted to their own post
        if ($event->user->id === $event->post->user_id) {
            return;
        }

        // Check if post owner wants this type of notification
        if (! $event->post->user->wantsNotification('post_reactions')) {
            return;
        }

        // Check for duplicate notification using reaction_id (unique per reaction)
        $existingNotification = $event->post->user->notifications()
            ->where('type', PostReacted::class)
            ->whereJsonContains('data->reaction_id', $event->reaction->id)
            ->exists();

        if ($existingNotification) {
            return;
        }

        // Send the notification
        $event->post->user->notify(
            new PostReacted($event->user, $event->post, $event->reaction)
        );
    }
}
