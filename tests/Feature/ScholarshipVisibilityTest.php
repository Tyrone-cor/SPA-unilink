<?php

use App\Models\Scholarship;
use App\Models\School;
use App\Models\User;

beforeEach(function () {
    // Create schools for testing directly
    $this->school1 = School::create([
        'name' => 'Test School 1',
        'short_name' => 'TS1',
        'location' => 'Test Location 1',
        'status' => 'active',
    ]);
    $this->school2 = School::create([
        'name' => 'Test School 2',
        'short_name' => 'TS2',
        'location' => 'Test Location 2',
        'status' => 'active',
    ]);
});

test('public scholarships are visible to all authenticated users', function () {
    $creator = User::factory()->create(['school_id' => $this->school1->id]);
    $viewer = User::factory()->create(['school_id' => $this->school2->id]);

    $scholarship = Scholarship::factory()->create([
        'created_by' => $creator->id,
        'visibility' => 'public',
        'status' => 'active',
        'deadline' => now()->addMonth(),
    ]);

    $visibleScholarships = Scholarship::visibleToUser($viewer)->get();

    expect($visibleScholarships)->toHaveCount(1);
    expect($visibleScholarships->first()->id)->toBe($scholarship->id);
});

test('public scholarships are visible to unauthenticated users', function () {
    $creator = User::factory()->create(['school_id' => $this->school1->id]);

    $scholarship = Scholarship::factory()->create([
        'created_by' => $creator->id,
        'visibility' => 'public',
        'status' => 'active',
        'deadline' => now()->addMonth(),
    ]);

    $visibleScholarships = Scholarship::visibleToUser(null)->get();

    expect($visibleScholarships)->toHaveCount(1);
    expect($visibleScholarships->first()->id)->toBe($scholarship->id);
});

test('same_school_only scholarships are visible to users from the same school', function () {
    $creator = User::factory()->create(['school_id' => $this->school1->id]);
    $sameSchoolUser = User::factory()->create(['school_id' => $this->school1->id]);

    $scholarship = Scholarship::factory()->create([
        'created_by' => $creator->id,
        'visibility' => 'same_school_only',
        'status' => 'active',
        'deadline' => now()->addMonth(),
    ]);

    $visibleScholarships = Scholarship::visibleToUser($sameSchoolUser)->get();

    expect($visibleScholarships)->toHaveCount(1);
    expect($visibleScholarships->first()->id)->toBe($scholarship->id);
});

test('same_school_only scholarships are not visible to users from different schools', function () {
    $creator = User::factory()->create(['school_id' => $this->school1->id]);
    $differentSchoolUser = User::factory()->create(['school_id' => $this->school2->id]);

    $scholarship = Scholarship::factory()->create([
        'created_by' => $creator->id,
        'visibility' => 'same_school_only',
        'status' => 'active',
        'deadline' => now()->addMonth(),
    ]);

    $visibleScholarships = Scholarship::visibleToUser($differentSchoolUser)->get();

    expect($visibleScholarships)->toHaveCount(0);
});

test('same_school_only scholarships are not visible to users without a school', function () {
    $creator = User::factory()->create(['school_id' => $this->school1->id]);
    $noSchoolUser = User::factory()->create(['school_id' => null]);

    $scholarship = Scholarship::factory()->create([
        'created_by' => $creator->id,
        'visibility' => 'same_school_only',
        'status' => 'active',
        'deadline' => now()->addMonth(),
    ]);

    $visibleScholarships = Scholarship::visibleToUser($noSchoolUser)->get();

    expect($visibleScholarships)->toHaveCount(0);
});

test('same_school_only scholarships are not visible to unauthenticated users', function () {
    $creator = User::factory()->create(['school_id' => $this->school1->id]);

    $scholarship = Scholarship::factory()->create([
        'created_by' => $creator->id,
        'visibility' => 'same_school_only',
        'status' => 'active',
        'deadline' => now()->addMonth(),
    ]);

    $visibleScholarships = Scholarship::visibleToUser(null)->get();

    expect($visibleScholarships)->toHaveCount(0);
});

test('creator can always see their own scholarships regardless of visibility', function () {
    $creator = User::factory()->create(['school_id' => $this->school1->id]);

    $scholarship = Scholarship::factory()->create([
        'created_by' => $creator->id,
        'visibility' => 'same_school_only',
        'status' => 'active',
        'deadline' => now()->addMonth(),
    ]);

    // Even if we change their school after creation
    $creator->update(['school_id' => $this->school2->id]);

    $visibleScholarships = Scholarship::visibleToUser($creator)->get();

    expect($visibleScholarships)->toHaveCount(1);
    expect($visibleScholarships->first()->id)->toBe($scholarship->id);
});

test('scholarship can be created with visibility field', function () {
    $user = User::factory()->create(['role' => 'admin']);

    $response = $this->actingAs($user)->post('/scholarships', [
        'title' => 'Test Scholarship',
        'description' => 'Test description for the scholarship',
        'provider' => 'Test Provider',
        'requirements' => 'Test requirements',
        'application_process' => 'Test application process',
        'deadline' => now()->addMonth()->format('Y-m-d'),
        'visibility' => 'same_school_only',
    ]);

    $response->assertRedirect();

    $scholarship = Scholarship::where('title', 'Test Scholarship')->first();
    expect($scholarship)->not->toBeNull();
    expect($scholarship->visibility)->toBe('same_school_only');
});

test('scholarship visibility defaults to public when not specified', function () {
    $user = User::factory()->create(['role' => 'admin']);

    $response = $this->actingAs($user)->post('/scholarships', [
        'title' => 'Test Scholarship Without Visibility',
        'description' => 'Test description for the scholarship',
        'provider' => 'Test Provider',
        'requirements' => 'Test requirements',
        'application_process' => 'Test application process',
        'deadline' => now()->addMonth()->format('Y-m-d'),
    ]);

    $response->assertRedirect();

    $scholarship = Scholarship::where('title', 'Test Scholarship Without Visibility')->first();
    expect($scholarship)->not->toBeNull();
    expect($scholarship->visibility)->toBe('public');
});
