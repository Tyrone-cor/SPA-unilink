<?php

use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\ChatParticipant;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->otherUser = User::factory()->create();
});

describe('conversations', function () {
    it('returns empty conversations for new user', function () {
        $response = $this->actingAs($this->user)
            ->getJson('/messages/conversations');

        $response->assertSuccessful()
            ->assertJsonStructure(['conversations']);
    });

    it('returns user conversations', function () {
        $conversation = ChatConversation::factory()->create([
            'created_by' => $this->user->id,
        ]);

        ChatParticipant::factory()->create([
            'conversation_id' => $conversation->id,
            'user_id' => $this->user->id,
            'role' => 'owner',
        ]);

        $response = $this->actingAs($this->user)
            ->getJson('/messages/conversations');

        $response->assertSuccessful()
            ->assertJsonCount(1, 'conversations');
    });

    it('requires authentication', function () {
        $response = $this->getJson('/messages/conversations');

        $response->assertUnauthorized();
    });
});

describe('start private conversation', function () {
    it('can start a private conversation with another user', function () {
        $response = $this->actingAs($this->user)
            ->postJson('/messages/conversations/private', [
                'user_id' => $this->otherUser->id,
            ]);

        $response->assertSuccessful()
            ->assertJsonStructure([
                'conversation' => ['id', 'type', 'participants'],
                'is_new',
            ]);

        expect($response->json('conversation.type'))->toBe('private');
        expect($response->json('is_new'))->toBeTrue();
    });

    it('returns existing conversation if already exists', function () {
        // Create existing private conversation
        $conversation = ChatConversation::factory()->private()->create([
            'created_by' => $this->user->id,
        ]);

        ChatParticipant::factory()->create([
            'conversation_id' => $conversation->id,
            'user_id' => $this->user->id,
        ]);

        ChatParticipant::factory()->create([
            'conversation_id' => $conversation->id,
            'user_id' => $this->otherUser->id,
        ]);

        $response = $this->actingAs($this->user)
            ->postJson('/messages/conversations/private', [
                'user_id' => $this->otherUser->id,
            ]);

        $response->assertSuccessful();
        expect($response->json('is_new'))->toBeFalse();
        expect($response->json('conversation.id'))->toBe($conversation->id);
    });

    it('cannot start a conversation with yourself', function () {
        $response = $this->actingAs($this->user)
            ->postJson('/messages/conversations/private', [
                'user_id' => $this->user->id,
            ]);

        $response->assertStatus(422);
    });
});

describe('create group', function () {
    it('can create a group conversation', function () {
        $response = $this->actingAs($this->user)
            ->postJson('/messages/conversations/group', [
                'name' => 'Test Group',
                'members' => [$this->otherUser->id],
            ]);

        $response->assertSuccessful()
            ->assertJsonPath('conversation.type', 'group')
            ->assertJsonPath('conversation.name', 'Test Group');
    });

    it('requires at least one member', function () {
        $response = $this->actingAs($this->user)
            ->postJson('/messages/conversations/group', [
                'name' => 'Test Group',
                'members' => [],
            ]);

        $response->assertStatus(422);
    });

    it('requires a name', function () {
        $response = $this->actingAs($this->user)
            ->postJson('/messages/conversations/group', [
                'members' => [$this->otherUser->id],
            ]);

        $response->assertStatus(422);
    });
});

describe('send message', function () {
    beforeEach(function () {
        $this->conversation = ChatConversation::factory()->create([
            'created_by' => $this->user->id,
        ]);

        ChatParticipant::factory()->create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->user->id,
        ]);

        ChatParticipant::factory()->create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->otherUser->id,
        ]);
    });

    it('can send a text message', function () {
        $response = $this->actingAs($this->user)
            ->postJson("/messages/conversations/{$this->conversation->id}/messages", [
                'content' => 'Hello, world!',
            ]);

        $response->assertSuccessful()
            ->assertJsonPath('message.content', 'Hello, world!')
            ->assertJsonPath('message.type', 'text');
    });

    it('cannot send message to conversation user is not part of', function () {
        $otherConversation = ChatConversation::factory()->create();

        $response = $this->actingAs($this->user)
            ->postJson("/messages/conversations/{$otherConversation->id}/messages", [
                'content' => 'Hello!',
            ]);

        $response->assertForbidden();
    });

    it('requires content or attachments', function () {
        $response = $this->actingAs($this->user)
            ->postJson("/messages/conversations/{$this->conversation->id}/messages", []);

        $response->assertStatus(422);
    });
});

describe('delete message', function () {
    beforeEach(function () {
        $this->conversation = ChatConversation::factory()->create([
            'created_by' => $this->user->id,
        ]);

        ChatParticipant::factory()->create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->user->id,
        ]);
    });

    it('can delete own message', function () {
        $message = ChatMessage::factory()->create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->user->id,
            'content' => 'Test message',
        ]);

        $response = $this->actingAs($this->user)
            ->deleteJson("/messages/messages/{$message->id}");

        $response->assertSuccessful();
        expect(ChatMessage::find($message->id))->toBeNull();
    });

    it('cannot delete other users message', function () {
        $message = ChatMessage::factory()->create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->otherUser->id,
            'content' => 'Test message',
        ]);

        $response = $this->actingAs($this->user)
            ->deleteJson("/messages/messages/{$message->id}");

        $response->assertForbidden();
    });
});

describe('group management', function () {
    beforeEach(function () {
        $this->group = ChatConversation::factory()->group()->create([
            'created_by' => $this->user->id,
        ]);

        ChatParticipant::factory()->owner()->create([
            'conversation_id' => $this->group->id,
            'user_id' => $this->user->id,
        ]);

        ChatParticipant::factory()->create([
            'conversation_id' => $this->group->id,
            'user_id' => $this->otherUser->id,
        ]);
    });

    it('owner can update group', function () {
        $response = $this->actingAs($this->user)
            ->putJson("/messages/conversations/{$this->group->id}", [
                'name' => 'Updated Group Name',
            ]);

        $response->assertSuccessful();
        expect($this->group->fresh()->name)->toBe('Updated Group Name');
    });

    it('member cannot update group', function () {
        $response = $this->actingAs($this->otherUser)
            ->putJson("/messages/conversations/{$this->group->id}", [
                'name' => 'Updated Group Name',
            ]);

        $response->assertForbidden();
    });

    it('owner can delete group', function () {
        $response = $this->actingAs($this->user)
            ->deleteJson("/messages/conversations/{$this->group->id}");

        $response->assertSuccessful();
    });

    it('owner can add participants', function () {
        $newUser = User::factory()->create();

        $response = $this->actingAs($this->user)
            ->postJson("/messages/conversations/{$this->group->id}/participants", [
                'user_ids' => [$newUser->id],
            ]);

        $response->assertSuccessful();
        expect($this->group->hasUser($newUser->id))->toBeTrue();
    });

    it('owner can remove participants', function () {
        $response = $this->actingAs($this->user)
            ->deleteJson("/messages/conversations/{$this->group->id}/participants/{$this->otherUser->id}");

        $response->assertSuccessful();
        expect($this->group->fresh()->hasUser($this->otherUser->id))->toBeFalse();
    });
});

describe('blocking', function () {
    it('can block a user', function () {
        $response = $this->actingAs($this->user)
            ->postJson("/messages/users/{$this->otherUser->id}/block");

        $response->assertSuccessful();

        $this->assertDatabaseHas('blocked_users', [
            'user_id' => $this->user->id,
            'blocked_user_id' => $this->otherUser->id,
        ]);
    });

    it('can unblock a user', function () {
        // First block the user
        $this->actingAs($this->user)
            ->postJson("/messages/users/{$this->otherUser->id}/block");

        // Then unblock
        $response = $this->actingAs($this->user)
            ->deleteJson("/messages/users/{$this->otherUser->id}/block");

        $response->assertSuccessful();

        $this->assertDatabaseMissing('blocked_users', [
            'user_id' => $this->user->id,
            'blocked_user_id' => $this->otherUser->id,
        ]);
    });
});

describe('messages pagination', function () {
    beforeEach(function () {
        $this->conversation = ChatConversation::factory()->create([
            'created_by' => $this->user->id,
        ]);

        ChatParticipant::factory()->create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->user->id,
        ]);
    });

    it('returns paginated messages', function () {
        ChatMessage::factory()->count(30)->create([
            'conversation_id' => $this->conversation->id,
            'user_id' => $this->user->id,
        ]);

        $response = $this->actingAs($this->user)
            ->getJson("/messages/conversations/{$this->conversation->id}/messages");

        $response->assertSuccessful()
            ->assertJsonStructure([
                'messages',
                'has_more',
                'next_cursor',
            ]);
    });
});
