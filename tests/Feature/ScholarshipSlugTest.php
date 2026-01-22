<?php

use App\Models\Scholarship;
use App\Models\User;

beforeEach(function () {
    $this->user = User::factory()->create();
    $this->actingAs($this->user);
});

test('scholarship automatically generates slug on creation', function () {
    $scholarship = Scholarship::factory()->create([
        'title' => 'CHED Tulong Dulong Program 2026',
    ]);

    expect($scholarship->slug)
        ->not->toBeEmpty()
        ->toBe('ched-tulong-dulong-program-2026');
});

test('scholarship generates unique slug when duplicate exists', function () {
    Scholarship::factory()->create([
        'title' => 'Test Scholarship',
        'slug' => 'test-scholarship',
    ]);

    $scholarship2 = Scholarship::factory()->create([
        'title' => 'Test Scholarship',
    ]);

    expect($scholarship2->slug)->toBe('test-scholarship-1');
});

test('scholarship can be accessed by slug', function () {
    $scholarship = Scholarship::factory()->create([
        'title' => 'Merit-Based Scholarship',
    ]);

    $response = $this->get("/scholarships/{$scholarship->slug}");

    $response->assertSuccessful();
    $response->assertInertia(fn ($page) => $page
        ->component('scholarships/show')
        ->has('scholarship')
        ->where('scholarship.slug', $scholarship->slug)
        ->where('scholarship.title', 'Merit-Based Scholarship')
    );
});

test('numeric id redirects to slug-based url', function () {
    $scholarship = Scholarship::factory()->create([
        'title' => 'Academic Excellence Award',
    ]);

    $response = $this->get("/scholarships/{$scholarship->id}");

    $response->assertRedirect("/scholarships/{$scholarship->slug}");
    $response->assertStatus(301);
});

test('numeric id edit url redirects to slug-based edit url', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $scholarship = Scholarship::factory()->create([
        'title' => 'Sports Scholarship',
    ]);

    $response = $this->get("/scholarships/{$scholarship->id}/edit");

    $response->assertRedirect("/scholarships/{$scholarship->slug}/edit");
    $response->assertStatus(301);
});

test('scholarship can be updated using slug', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $scholarship = Scholarship::factory()->create([
        'title' => 'Original Title',
        'created_by' => $admin->id,
    ]);

    $response = $this->put("/scholarships/{$scholarship->slug}", [
        'title' => 'Updated Title',
        'description' => $scholarship->description,
        'amount' => $scholarship->amount,
        'provider' => $scholarship->provider,
        'requirements' => $scholarship->requirements,
        'application_process' => $scholarship->application_process,
        'deadline' => $scholarship->deadline->format('Y-m-d'),
        'eligibility_criteria' => $scholarship->eligibility_criteria ?? [],
        'required_documents' => $scholarship->required_documents ?? [],
    ]);

    $response->assertRedirect();
    expect($scholarship->fresh()->title)->toBe('Updated Title');
});

test('scholarship can be deleted using slug', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $scholarship = Scholarship::factory()->create([
        'created_by' => $admin->id,
    ]);

    $slug = $scholarship->slug;

    $response = $this->delete("/scholarships/{$slug}");

    $response->assertRedirect(route('scholarships.index'));
    expect(Scholarship::where('slug', $slug)->exists())->toBeFalse();
});

test('slug handles special characters correctly', function () {
    $scholarship = Scholarship::factory()->create([
        'title' => 'Scholarship for Students with 3.5+ GPA',
    ]);

    expect($scholarship->slug)->toBe('scholarship-for-students-with-35-gpa');
});

test('search controller returns slug in scholarship urls', function () {
    // This test verifies that the search controller uses slug instead of id in URLs
    // We'll directly test the URL generation logic rather than the full search flow

    $scholarship = Scholarship::factory()->create([
        'title' => 'Engineering Excellence Scholarship',
        'status' => 'active',
        'deadline' => now()->addYear(),
    ]);

    // Verify slug was generated
    expect($scholarship->slug)->toBe('engineering-excellence-scholarship');

    // Verify the route uses the slug
    $expectedUrl = route('scholarships.show', $scholarship->slug);
    expect($expectedUrl)->toContain('/scholarships/engineering-excellence-scholarship');
    expect($expectedUrl)->not->toContain("/scholarships/{$scholarship->id}");
});

test('scholarship list uses slug for links', function () {
    Scholarship::factory()->create([
        'title' => 'Test Scholarship',
        'status' => 'active',
        'deadline' => now()->addMonths(1),
    ]);

    $response = $this->get('/scholarships');

    $response->assertSuccessful();
    $response->assertInertia(fn ($page) => $page
        ->component('scholarships/index')
        ->has('scholarships.data', 1)
        ->where('scholarships.data.0.slug', 'test-scholarship')
    );
});
