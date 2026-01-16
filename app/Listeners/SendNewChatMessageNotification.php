<?php

namespace App\Listeners;

use App\Events\Chat\MessageSent;
use App\Notifications\NewChatMessage;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendNewChatMessageNotification implements ShouldQueue
{
    /**
     * Handle the event.
     */
    public function handle(MessageSent $event): void
    {
        $message = $event->message;
        $sender = $message->user;
        $conversation = $message->conversation;

        // Don't send notifications for system messages
        if ($message->isSystemMessage()) {
            return;
        }

        // Get all other participants in the conversation
        $participants = $conversation->activeParticipants()
            ->where('user_id', '!=', $sender->id)
            ->with('user')
            ->get();

        foreach ($participants as $participant) {
            $recipient = $participant->user;

            // Check if recipient wants this type of notification
            if (! $recipient->wantsNotification('chat_messages')) {
                continue;
            }

            // Check if recipient has muted this conversation
            if ($participant->is_muted) {
                continue;
            }

            // Check for duplicate notification using message_id (primary dedup key)
            // This ensures we never send duplicate notifications for the same message
            $existingNotification = $recipient->notifications()
                ->where('type', NewChatMessage::class)
                ->whereJsonContains('data->message_id', $message->id)
                ->exists();

            if ($existingNotification) {
                continue;
            }

            // Send the notification
            $recipient->notify(
                new NewChatMessage($sender, $conversation, $message)
            );
        }
    }
}
