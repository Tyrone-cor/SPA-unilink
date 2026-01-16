<?php

namespace App\Listeners;

use App\Events\CommentReplyAdded;
use App\Notifications\CommentReplied;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendCommentReplyNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(CommentReplyAdded $event): void
    {
        // Don't notify if user replied to their own comment
        if ($event->user->id === $event->parentComment->user_id) {
            return;
        }

        // Check if comment owner wants this type of notification
        if (! $event->parentComment->user->wantsNotification('comment_replies')) {
            return;
        }

        // Check for duplicate notification using reply_id (unique per reply)
        $existingNotification = $event->parentComment->user->notifications()
            ->where('type', CommentReplied::class)
            ->whereJsonContains('data->reply_id', $event->reply->id)
            ->exists();

        if ($existingNotification) {
            return;
        }

        // Send the notification
        $event->parentComment->user->notify(
            new CommentReplied($event->user, $event->parentComment, $event->reply)
        );
    }
}
