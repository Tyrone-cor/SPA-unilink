<?php

use App\Models\Post;
use App\Models\Share;
use App\Models\User;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\assertDatabaseHas;

test('user can share a post to timeline', function () {
    $user = User::factory()->create();
    $postAuthor = User::factory()->create();
    $post = Post::factory()->create([
        'user_id' => $postAuthor->id,
        'status' => 'published',
    ]);

    actingAs($user)
        ->postJson("/posts/{$post->uuid}/share/timeline", [
            'message' => 'Great post!',
            'privacy_scope' => 'public',
            'visibility' => 'public',
        ])
        ->assertSuccessful()
        ->assertJson([
            'success' => true,
            'message' => 'Post shared successfully!',
        ])
        ->assertJsonPath('share.data.uuid', fn ($value) => is_string($value) && $value !== '');

    assertDatabaseHas('shares', [
        'user_id' => $user->id,
        'post_id' => $post->id,
        'message' => 'Great post!',
        'share_type' => 'direct',
        'privacy_scope' => 'public',
    ]);
});

test('user cannot share the same post twice to timeline', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);

    Share::factory()->create([
        'user_id' => $user->id,
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    actingAs($user)
        ->postJson("/posts/{$post->uuid}/share/timeline", [
            'privacy_scope' => 'public',
        ])
        ->assertStatus(422)
        ->assertJson([
            'success' => false,
            'message' => 'You have already shared this post!',
        ]);
});

test('external share is recorded correctly', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);

    actingAs($user)
        ->postJson("/posts/{$post->uuid}/share/external", [
            'platform' => 'facebook',
        ])
        ->assertSuccessful()
        ->assertJson([
            'success' => true,
            'message' => 'Share recorded successfully!',
        ]);

    assertDatabaseHas('shares', [
        'user_id' => $user->id,
        'post_id' => $post->id,
        'share_type' => 'facebook',
    ]);
});

test('user can update their share message', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);
    $share = Share::factory()->create([
        'user_id' => $user->id,
        'post_id' => $post->id,
        'message' => 'Original message',
    ]);

    actingAs($user)
        ->putJson("/shares/{$share->uuid}", [
            'message' => 'Updated message',
            'privacy_scope' => 'friends',
            'visibility' => 'connections_only',
        ])
        ->assertSuccessful()
        ->assertJson([
            'success' => true,
            'message' => 'Share updated successfully!',
        ]);

    assertDatabaseHas('shares', [
        'id' => $share->id,
        'message' => 'Updated message',
        'privacy_scope' => 'friends',
        'visibility' => 'connections_only',
    ]);
});

test('user cannot update another users share', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);
    $share = Share::factory()->create([
        'user_id' => $otherUser->id,
        'post_id' => $post->id,
    ]);

    actingAs($user)
        ->putJson("/shares/{$share->uuid}", [
            'message' => 'Trying to hack',
        ])
        ->assertForbidden();
});

test('user can delete their share', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);
    $share = Share::factory()->create([
        'user_id' => $user->id,
        'post_id' => $post->id,
    ]);

    actingAs($user)
        ->deleteJson("/shares/{$share->uuid}")
        ->assertSuccessful()
        ->assertJson([
            'success' => true,
            'message' => 'Share removed successfully!',
        ]);

    expect(Share::find($share->id))->toBeNull();
});

test('user cannot delete another users share', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);
    $share = Share::factory()->create([
        'user_id' => $otherUser->id,
        'post_id' => $post->id,
    ]);

    actingAs($user)
        ->deleteJson("/shares/{$share->uuid}")
        ->assertForbidden();

    expect(Share::find($share->id))->not->toBeNull();
});

test('shares count is returned correctly', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);
    Share::factory()->count(3)->create([
        'post_id' => $post->id,
        'share_type' => 'direct',
    ]);

    actingAs($user)
        ->getJson("/posts/{$post->uuid}/shares")
        ->assertSuccessful()
        ->assertJsonStructure([
            'success',
            'shares' => [
                'data' => [
                    '*' => [
                        'id',
                        'user_id',
                        'post_id',
                        'message',
                        'share_type',
                        'created_at',
                        'user',
                    ],
                ],
            ],
        ]);
});

test('share requires valid privacy scope', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);

    actingAs($user)
        ->postJson("/posts/{$post->uuid}/share/timeline", [
            'privacy_scope' => 'invalid_scope',
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['privacy_scope']);
});

test('share message has maximum length', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create(['status' => 'published']);

    actingAs($user)
        ->postJson("/posts/{$post->uuid}/share/timeline", [
            'message' => str_repeat('a', 501),
            'privacy_scope' => 'public',
        ])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['message']);
});
