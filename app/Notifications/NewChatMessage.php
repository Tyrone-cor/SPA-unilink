<?php

namespace App\Notifications;

use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\User;

class NewChatMessage extends BaseNotification
{
    /**
     * The chat conversation.
     */
    protected ChatConversation $conversation;

    /**
     * The message that was sent.
     */
    protected ChatMessage $message;

    /**
     * Create a new notification instance.
     */
    public function __construct(User $actor, ChatConversation $conversation, ChatMessage $message)
    {
        $this->actor = $actor;
        $this->conversation = $conversation;
        $this->message = $message;
    }

    public function getType(): string
    {
        return 'new_chat_message';
    }

    public function getMessage(): string
    {
        $conversationName = $this->conversation->is_group
            ? $this->conversation->name
            : $this->actor->name;

        return "{$this->actor->name} sent you a message";
    }

    public function getUrl(): string
    {
        return route('chat.conversation', $this->conversation->uuid);
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [
            'conversation_id' => $this->conversation->id,
            'conversation_uuid' => $this->conversation->uuid,
            'conversation_name' => $this->conversation->is_group
                ? $this->conversation->name
                : $this->actor->name,
            'is_group' => $this->conversation->is_group,
            'message_id' => $this->message->id,
            'message_preview' => \Illuminate\Support\Str::limit($this->message->content ?? '', 100),
            'message_type' => $this->message->type,
        ];
    }
}
