<?php

namespace App\Notifications;

use App\Models\User;

class UserConnected extends BaseNotification
{
    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor)
    {
        $this->actor = $actor;
    }

    public function getType(): string
    {
        return 'user_connected';
    }

    public function getMessage(): string
    {
        return "{$this->actor->name} started connecting with you";
    }

    public function getUrl(): string
    {
        return route('profile.show', $this->actor->id);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [
            'user_id' => $this->actor->id,
            'bio_preview' => $this->actor->bio ? \Illuminate\Support\Str::limit($this->actor->bio, 100) : null,
        ];
    }
}
