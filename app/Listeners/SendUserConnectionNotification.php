<?php

namespace App\Listeners;

use App\Events\UserConnectionCreated;
use App\Notifications\UserConnected;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendUserConnectionNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(UserConnectionCreated $event): void
    {
        // Check if the connected user wants this type of notification
        if (! $event->connected->wantsNotification('user_connections')) {
            return;
        }

        // Check for duplicate notification (same connector within last hour)
        $existingNotification = $event->connected->notifications()
            ->where('type', UserConnected::class)
            ->where('created_at', '>=', now()->subHour())
            ->whereJsonContains('data->actor->id', $event->connector->id)
            ->exists();

        if ($existingNotification) {
            return;
        }

        // Send the notification
        $event->connected->notify(
            new UserConnected($event->connector)
        );
    }
}
