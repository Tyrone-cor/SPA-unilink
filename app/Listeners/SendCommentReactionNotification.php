<?php

namespace App\Listeners;

use App\Events\CommentReactionAdded;
use App\Notifications\CommentReacted;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendCommentReactionNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(CommentReactionAdded $event): void
    {
        // Don't notify if user reacted to their own comment
        if ($event->user->id === $event->comment->user_id) {
            return;
        }

        // Check if comment owner wants this type of notification
        if (! $event->comment->user->wantsNotification('comment_reactions')) {
            return;
        }

        // Check for duplicate notification using reaction_id (unique per reaction)
        $existingNotification = $event->comment->user->notifications()
            ->where('type', CommentReacted::class)
            ->whereJsonContains('data->reaction_id', $event->reaction->id)
            ->exists();

        if ($existingNotification) {
            return;
        }

        // Send the notification
        $event->comment->user->notify(
            new CommentReacted($event->user, $event->comment, $event->reaction)
        );
    }
}
