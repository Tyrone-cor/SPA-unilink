<?php

use App\Models\Comment;
use App\Models\Scholarship;
use App\Models\User;

test('user can add a comment to a scholarship', function () {
    $user = User::factory()->create();
    $scholarship = Scholarship::factory()->create();

    $response = $this->actingAs($user)->postJson("/scholarships/{$scholarship->id}/comments", [
        'content' => 'This is a great scholarship opportunity!',
    ]);

    $response->assertSuccessful()
        ->assertJsonStructure([
            'success',
            'comment' => [
                'id',
                'content',
                'user',
            ],
        ]);

    expect($scholarship->comments()->count())->toBe(1);
});

test('user can list comments on a scholarship', function () {
    $user = User::factory()->create();
    $scholarship = Scholarship::factory()->create();

    // Create some comments
    Comment::create([
        'user_id' => $user->id,
        'commentable_type' => Scholarship::class,
        'commentable_id' => $scholarship->id,
        'content' => 'First comment',
    ]);

    Comment::create([
        'user_id' => $user->id,
        'commentable_type' => Scholarship::class,
        'commentable_id' => $scholarship->id,
        'content' => 'Second comment',
    ]);

    $response = $this->actingAs($user)->getJson("/scholarships/{$scholarship->id}/comments");

    $response->assertSuccessful()
        ->assertJsonStructure([
            'success',
            'comments',
            'total',
        ])
        ->assertJson([
            'total' => 2,
        ]);
});

test('user can reply to a comment on a scholarship', function () {
    $user = User::factory()->create();
    $scholarship = Scholarship::factory()->create();

    // Create a parent comment
    $parentComment = Comment::create([
        'user_id' => $user->id,
        'commentable_type' => Scholarship::class,
        'commentable_id' => $scholarship->id,
        'content' => 'Parent comment',
    ]);

    $response = $this->actingAs($user)->postJson("/scholarships/{$scholarship->id}/comments", [
        'content' => 'This is a reply',
        'parent_id' => $parentComment->id,
    ]);

    $response->assertSuccessful();
    expect($scholarship->comments()->count())->toBe(2);
    expect(Comment::where('parent_id', $parentComment->id)->count())->toBe(1);
});
