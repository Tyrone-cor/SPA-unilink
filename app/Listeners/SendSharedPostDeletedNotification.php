<?php

namespace App\Listeners;

use App\Events\SharedPostDeleted;
use App\Models\User;
use App\Notifications\SharedPostDeleted as SharedPostDeletedNotification;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendSharedPostDeletedNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(SharedPostDeleted $event): void
    {
        // Notify each user who shared the post
        foreach ($event->sharesData as $shareData) {
            // Skip if the share belongs to the post author (they deleted their own post)
            if ($shareData['user_id'] === $event->postAuthorId) {
                continue;
            }

            // Get the user who shared the post
            $sharer = User::find($shareData['user_id']);

            if (! $sharer) {
                continue;
            }

            // Check if the user wants this type of notification (using post_shares preference)
            if (! $sharer->wantsNotification('post_shares')) {
                continue;
            }

            // Send notification to the user who shared the post
            $sharer->notify(
                new SharedPostDeletedNotification(
                    $event->postAuthorId,
                    $event->postAuthorName,
                    $event->postId,
                    $event->postTitle,
                    $shareData['share_id'],
                    $shareData['share_uuid']
                )
            );
        }
    }
}
