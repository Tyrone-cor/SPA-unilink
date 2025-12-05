<?php

use App\Models\ChatConversation;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

/**
 * Chat conversation channel - Private channel for each conversation.
 * Only participants of the conversation can join.
 */
Broadcast::channel('chat.conversation.{conversationId}', function (User $user, int $conversationId) {
    $conversation = ChatConversation::find($conversationId);

    if (! $conversation) {
        return false;
    }

    return $conversation->hasUser($user->id);
});

/**
 * User presence channel - To show online status and typing indicators.
 */
Broadcast::channel('chat.user.{userId}', function (User $user, int $userId) {
    if ($user->id === $userId) {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'avatar' => $user->avatar,
        ];
    }

    return false;
});
