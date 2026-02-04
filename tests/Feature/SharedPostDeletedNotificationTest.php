<?php

use App\Events\SharedPostDeleted;
use App\Models\Post;
use App\Models\Share;
use App\Models\User;
use App\Notifications\SharedPostDeleted as SharedPostDeletedNotification;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\assertDatabaseMissing;

test('deleting a post deletes all associated shares', function () {
    $postAuthor = User::factory()->create();
    $post = Post::factory()->create([
        'user_id' => $postAuthor->id,
        'status' => 'published',
    ]);

    // Create multiple users who shared this post
    $sharer1 = User::factory()->create();
    $sharer2 = User::factory()->create();
    $sharer3 = User::factory()->create();

    $share1 = Share::factory()->create([
        'user_id' => $sharer1->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    $share2 = Share::factory()->create([
        'user_id' => $sharer2->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    $share3 = Share::factory()->create([
        'user_id' => $sharer3->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    // Delete the post as the author
    actingAs($postAuthor)
        ->deleteJson("/posts/{$post->uuid}")
        ->assertSuccessful();

    // Verify all shares are deleted
    assertDatabaseMissing('shares', ['id' => $share1->id]);
    assertDatabaseMissing('shares', ['id' => $share2->id]);
    assertDatabaseMissing('shares', ['id' => $share3->id]);
});

test('deleting a post dispatches SharedPostDeleted event', function () {
    Event::fake([SharedPostDeleted::class]);

    $postAuthor = User::factory()->create();
    $post = Post::factory()->create([
        'user_id' => $postAuthor->id,
        'status' => 'published',
    ]);

    $sharer = User::factory()->create();
    Share::factory()->create([
        'user_id' => $sharer->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    actingAs($postAuthor)
        ->deleteJson("/posts/{$post->uuid}")
        ->assertSuccessful();

    Event::assertDispatched(SharedPostDeleted::class, function ($event) use ($post, $postAuthor) {
        return $event->postId === $post->id
            && $event->postAuthorId === $postAuthor->id
            && ! empty($event->sharesData);
    });
});

test('users who shared a post receive notification when post is deleted', function () {
    Notification::fake();

    $postAuthor = User::factory()->create();
    $post = Post::factory()->create([
        'user_id' => $postAuthor->id,
        'status' => 'published',
    ]);

    // Create multiple users who shared this post
    $sharer1 = User::factory()->create();
    $sharer2 = User::factory()->create();
    $sharer3 = User::factory()->create();

    Share::factory()->create([
        'user_id' => $sharer1->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    Share::factory()->create([
        'user_id' => $sharer2->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    Share::factory()->create([
        'user_id' => $sharer3->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    // Delete the post
    actingAs($postAuthor)
        ->deleteJson("/posts/{$post->uuid}")
        ->assertSuccessful();

    // Verify each user who shared the post receives a notification
    Notification::assertSentTo(
        [$sharer1, $sharer2, $sharer3],
        SharedPostDeletedNotification::class,
        function ($notification) use ($post) {
            return $notification->getType() === 'shared_post_deleted'
                && str_contains($notification->getMessage(), 'has been removed');
        }
    );
});

test('post author does not receive notification when deleting their own shared post', function () {
    Notification::fake();

    $postAuthor = User::factory()->create();
    $post = Post::factory()->create([
        'user_id' => $postAuthor->id,
        'status' => 'published',
    ]);

    // Post author shares their own post
    Share::factory()->create([
        'user_id' => $postAuthor->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    // Another user also shares it
    $otherUser = User::factory()->create();
    Share::factory()->create([
        'user_id' => $otherUser->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    // Delete the post
    actingAs($postAuthor)
        ->deleteJson("/posts/{$post->uuid}")
        ->assertSuccessful();

    // Verify post author does not receive notification
    Notification::assertNotSentTo($postAuthor, SharedPostDeletedNotification::class);

    // But other user does
    Notification::assertSentTo($otherUser, SharedPostDeletedNotification::class);
});

test('no event is dispatched when deleting a post with no shares', function () {
    Event::fake([SharedPostDeleted::class]);

    $postAuthor = User::factory()->create();
    $post = Post::factory()->create([
        'user_id' => $postAuthor->id,
        'status' => 'published',
    ]);

    // Delete the post without any shares
    actingAs($postAuthor)
        ->deleteJson("/posts/{$post->uuid}")
        ->assertSuccessful();

    // Event should not be dispatched since there are no shares
    Event::assertNotDispatched(SharedPostDeleted::class);
});

test('notification is broadcast in real-time', function () {
    Notification::fake();

    $postAuthor = User::factory()->create();
    $post = Post::factory()->create([
        'user_id' => $postAuthor->id,
        'status' => 'published',
    ]);

    $sharer = User::factory()->create();
    Share::factory()->create([
        'user_id' => $sharer->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    actingAs($postAuthor)
        ->deleteJson("/posts/{$post->uuid}")
        ->assertSuccessful();

    // Verify notification includes broadcast channel
    Notification::assertSentTo($sharer, SharedPostDeletedNotification::class, function ($notification, $channels) {
        return in_array('broadcast', $channels);
    });
});
