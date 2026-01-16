<?php

use App\Events\PostReactionAdded;
use App\Events\UserConnectionCreated;
use App\Models\Post;
use App\Models\Reaction;
use App\Models\User;
use App\Notifications\PostReacted;
use App\Notifications\UserConnected;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actor = User::factory()->create();
});

describe('Notification API', function () {
    test('user can view notifications page', function () {
        $this->actingAs($this->user)
            ->get('/notifications')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->component('Notifications/Index'));
    });

    test('user can fetch notifications via API', function () {
        // Create a test notification
        $this->user->notify(new UserConnected($this->actor));

        $response = $this->actingAs($this->user)
            ->getJson('/api/notifications');

        $response->assertOk()
            ->assertJsonStructure([
                'notifications' => [
                    '*' => [
                        'id',
                        'type',
                        'message',
                        'url',
                        'actor',
                        'read_at',
                        'created_at',
                        'time_ago',
                    ],
                ],
                'unread_count',
            ]);

        expect($response->json('unread_count'))->toBe(1);
        expect($response->json('notifications'))->toHaveCount(1);
    });

    test('user can mark notification as read', function () {
        $this->user->notify(new UserConnected($this->actor));
        $notification = $this->user->notifications()->first();

        expect($notification->read_at)->toBeNull();

        $response = $this->actingAs($this->user)
            ->postJson("/notifications/{$notification->id}/read");

        $response->assertOk()
            ->assertJson(['success' => true, 'unread_count' => 0]);

        $notification->refresh();
        expect($notification->read_at)->not->toBeNull();
    });

    test('user can mark all notifications as read', function () {
        $this->user->notify(new UserConnected($this->actor));
        $this->user->notify(new UserConnected(User::factory()->create()));

        expect($this->user->unreadNotifications()->count())->toBe(2);

        $response = $this->actingAs($this->user)
            ->postJson('/notifications/read-all');

        $response->assertOk()
            ->assertJson(['success' => true, 'unread_count' => 0]);

        expect($this->user->fresh()->unreadNotifications()->count())->toBe(0);
    });

    test('user can delete notification', function () {
        $this->user->notify(new UserConnected($this->actor));
        $notification = $this->user->notifications()->first();

        $response = $this->actingAs($this->user)
            ->deleteJson("/notifications/{$notification->id}");

        $response->assertOk()
            ->assertJson(['success' => true]);

        expect($this->user->notifications()->count())->toBe(0);
    });

    test('user can get unread count', function () {
        $this->user->notify(new UserConnected($this->actor));
        $this->user->notify(new UserConnected(User::factory()->create()));

        $response = $this->actingAs($this->user)
            ->getJson('/api/notifications/unread-count');

        $response->assertOk()
            ->assertJson(['count' => 2]);
    });
});

describe('Notification Preferences', function () {
    test('user can view notification preferences', function () {
        $response = $this->actingAs($this->user)
            ->getJson('/api/notification-preferences');

        $response->assertOk()
            ->assertJsonStructure([
                'preferences' => [
                    'post_reactions',
                    'post_comments',
                    'post_shares',
                    'comment_reactions',
                    'comment_replies',
                    'user_connections',
                ],
                'notifications_enabled',
                'browser_notifications_enabled',
            ]);
    });

    test('user can update notification preferences', function () {
        $response = $this->actingAs($this->user)
            ->patchJson('/notification-preferences', [
                'preferences' => [
                    'post_reactions' => false,
                    'post_comments' => false,
                ],
            ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'preferences' => [
                    'post_reactions' => false,
                    'post_comments' => false,
                ],
            ]);

        expect($this->user->fresh()->wantsNotification('post_reactions'))->toBeFalse();
        expect($this->user->fresh()->wantsNotification('post_comments'))->toBeFalse();
    });

    test('user can disable all notifications', function () {
        $response = $this->actingAs($this->user)
            ->patchJson('/notification-preferences', [
                'notifications_enabled' => false,
            ]);

        $response->assertOk()
            ->assertJson([
                'success' => true,
                'notifications_enabled' => false,
            ]);

        expect($this->user->fresh()->wantsNotification('post_reactions'))->toBeFalse();
    });
});

describe('User Connection Notification', function () {
    test('user receives notification when connected', function () {
        Notification::fake();

        event(new UserConnectionCreated($this->actor, $this->user));

        Notification::assertSentTo(
            $this->user,
            UserConnected::class,
            fn ($notification) => $notification->getType() === 'user_connected'
        );
    });

    test('user does not receive notification when disabled', function () {
        Notification::fake();

        $this->user->update(['notifications_enabled' => false]);

        event(new UserConnectionCreated($this->actor, $this->user));

        Notification::assertNothingSent();
    });

    test('user does not receive notification when preference disabled', function () {
        Notification::fake();

        $this->user->update([
            'notification_preferences' => ['user_connections' => false],
        ]);

        event(new UserConnectionCreated($this->actor, $this->user));

        Notification::assertNothingSent();
    });
});

describe('Post Reaction Notification', function () {
    test('post owner receives notification when post is reacted to', function () {
        Notification::fake();

        $post = Post::factory()->create(['user_id' => $this->user->id]);
        $reaction = Reaction::factory()->create([
            'user_id' => $this->actor->id,
            'reactable_id' => $post->id,
            'reactable_type' => Post::class,
            'type' => 'like',
        ]);

        event(new PostReactionAdded($this->actor, $post, $reaction));

        Notification::assertSentTo(
            $this->user,
            PostReacted::class,
            fn ($notification) => $notification->getType() === 'post_reacted'
        );
    });

    test('user does not receive notification for own reaction', function () {
        Notification::fake();

        $post = Post::factory()->create(['user_id' => $this->user->id]);
        $reaction = Reaction::factory()->create([
            'user_id' => $this->user->id,
            'reactable_id' => $post->id,
            'reactable_type' => Post::class,
            'type' => 'like',
        ]);

        event(new PostReactionAdded($this->user, $post, $reaction));

        Notification::assertNothingSent();
    });
});
