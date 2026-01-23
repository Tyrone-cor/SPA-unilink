<?php

use App\Models\Scholarship;
use App\Models\User;

test('user can add a reaction to a scholarship', function () {
    $user = User::factory()->create();
    $scholarship = Scholarship::factory()->create();

    $response = $this->actingAs($user)->postJson(route('reactions.toggle'), [
        'reactable_id' => $scholarship->id,
        'reactable_type' => 'scholarship',
        'type' => 'like',
    ]);

    $response->assertSuccessful();
    expect($scholarship->reactions()->count())->toBe(1);
    expect($scholarship->reactions->first()->type)->toBe('like');
});

test('user can toggle off a reaction on a scholarship', function () {
    $user = User::factory()->create();
    $scholarship = Scholarship::factory()->create();

    // First, add a reaction
    $this->actingAs($user)->postJson(route('reactions.toggle'), [
        'reactable_id' => $scholarship->id,
        'reactable_type' => 'scholarship',
        'type' => 'like',
    ]);

    expect($scholarship->reactions()->count())->toBe(1);

    // Toggle off
    $response = $this->actingAs($user)->postJson(route('reactions.toggle'), [
        'reactable_id' => $scholarship->id,
        'reactable_type' => 'scholarship',
        'type' => 'like',
    ]);

    $response->assertSuccessful();
    expect($scholarship->fresh()->reactions()->count())->toBe(0);
});

test('user can change reaction type on a scholarship', function () {
    $user = User::factory()->create();
    $scholarship = Scholarship::factory()->create();

    // First, add a 'like' reaction
    $this->actingAs($user)->postJson(route('reactions.toggle'), [
        'reactable_id' => $scholarship->id,
        'reactable_type' => 'scholarship',
        'type' => 'like',
    ]);

    expect($scholarship->reactions->first()->type)->toBe('like');

    // Change to 'love'
    $response = $this->actingAs($user)->postJson(route('reactions.toggle'), [
        'reactable_id' => $scholarship->id,
        'reactable_type' => 'scholarship',
        'type' => 'love',
    ]);

    $response->assertSuccessful();
    $scholarship->refresh();
    expect($scholarship->reactions()->count())->toBe(1);
    expect($scholarship->reactions->first()->type)->toBe('love');
});

test('reaction toggle returns correct counts for scholarship', function () {
    $user = User::factory()->create();
    $scholarship = Scholarship::factory()->create();

    $response = $this->actingAs($user)->postJson(route('reactions.toggle'), [
        'reactable_id' => $scholarship->id,
        'reactable_type' => 'scholarship',
        'type' => 'like',
    ]);

    $response->assertSuccessful()
        ->assertJsonStructure([
            'counts',
            'current_reaction',
        ])
        ->assertJson([
            'current_reaction' => 'like',
        ]);
});
