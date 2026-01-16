<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

abstract class BaseNotification extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * The user who triggered the notification.
     */
    protected User $actor;

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    /**
     * Get the broadcast representation of the notification.
     */
    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->getNotificationData());
    }

    /**
     * Get the array representation of the notification for database storage.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return $this->getNotificationData();
    }

    /**
     * Get the notification type string (used for frontend routing).
     */
    abstract public function getType(): string;

    /**
     * Get the notification message text.
     */
    abstract public function getMessage(): string;

    /**
     * Get the URL the notification links to.
     */
    abstract public function getUrl(): string;

    /**
     * Get the base notification data structure.
     *
     * @return array<string, mixed>
     */
    protected function getNotificationData(): array
    {
        return [
            'type' => $this->getType(),
            'message' => $this->getMessage(),
            'url' => $this->getUrl(),
            'actor' => [
                'id' => $this->actor->id,
                'name' => $this->actor->name,
                'username' => $this->actor->username,
                'avatar' => $this->actor->getNotificationAvatarUrl(),
            ],
            ...$this->getAdditionalData(),
        ];
    }

    /**
     * Get additional data specific to the notification type.
     *
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [];
    }
}
