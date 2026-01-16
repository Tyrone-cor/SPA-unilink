<?php

namespace App\Listeners;

use App\Events\PostCommentAdded;
use App\Notifications\PostCommented;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendPostCommentNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(PostCommentAdded $event): void
    {
        // Don't notify if user commented on their own post
        if ($event->user->id === $event->post->user_id) {
            return;
        }

        // Check if post owner wants this type of notification
        if (! $event->post->user->wantsNotification('post_comments')) {
            return;
        }

        // Check for duplicate notification using comment_id (unique per comment)
        $existingNotification = $event->post->user->notifications()
            ->where('type', PostCommented::class)
            ->whereJsonContains('data->comment_id', $event->comment->id)
            ->exists();

        if ($existingNotification) {
            return;
        }

        // Send the notification
        $event->post->user->notify(
            new PostCommented($event->user, $event->post, $event->comment)
        );
    }
}
