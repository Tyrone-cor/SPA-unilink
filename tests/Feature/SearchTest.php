<?php

use App\Models\Group;
use App\Models\Organization;
use App\Models\Scholarship;
use App\Models\User;

test('guests are redirected to login when accessing search page', function () {
    $this->get(route('search.index'))->assertRedirect(route('login'));
});

test('guests are redirected to login when accessing search suggestions', function () {
    $this->get(route('search.suggestions'))->assertRedirect(route('login'));
});

test('authenticated users can access the search page', function () {
    $this->actingAs(User::factory()->create());

    $this->get(route('search.index'))->assertOk();
});

test('authenticated users can access search suggestions', function () {
    $this->actingAs(User::factory()->create());

    $this->getJson(route('search.suggestions', ['q' => 'test']))->assertOk();
});

test('search suggestions returns empty results for short queries', function () {
    $this->actingAs(User::factory()->create());

    $response = $this->getJson(route('search.suggestions', ['q' => 'a']));

    $response->assertOk()
        ->assertJson([
            'users' => [],
            'organizations' => [],
            'groups' => [],
            'scholarships' => [],
        ]);
});

test('search suggestions returns matching users', function () {
    $this->actingAs(User::factory()->create());
    $searchedUser = User::factory()->create(['name' => 'John Doe']);

    $response = $this->getJson(route('search.suggestions', ['q' => 'John']));

    $response->assertOk()
        ->assertJsonFragment(['name' => 'John Doe']);
});

test('search suggestions returns matching organizations', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    // Create organization directly since factory doesn't exist
    Organization::create([
        'name' => 'Tech Club',
        'slug' => 'tech-club',
        'status' => 'active',
        'created_by' => $user->id,
    ]);

    $response = $this->getJson(route('search.suggestions', ['q' => 'Tech']));

    $response->assertOk()
        ->assertJsonFragment(['name' => 'Tech Club']);
});

test('search suggestions returns matching groups', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    Group::factory()->create([
        'name' => 'Study Group',
        'status' => 'active',
        'visibility' => 'public',
    ]);

    $response = $this->getJson(route('search.suggestions', ['q' => 'Study']));

    $response->assertOk()
        ->assertJsonFragment(['name' => 'Study Group']);
});

test('search suggestions returns matching scholarships', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    // Create scholarship directly since factory doesn't exist
    Scholarship::create([
        'title' => 'Academic Excellence Award',
        'description' => 'Award for academic excellence',
        'provider' => 'University',
        'requirements' => 'GPA 3.5+',
        'application_process' => 'Apply online',
        'deadline' => now()->addMonths(3),
        'status' => 'active',
        'created_by' => $user->id,
    ]);

    $response = $this->getJson(route('search.suggestions', ['q' => 'Academic']));

    $response->assertOk()
        ->assertJsonFragment(['name' => 'Academic Excellence Award']);
});

test('search page shows results for a query', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    User::factory()->create(['name' => 'Jane Smith']);

    $response = $this->get(route('search.index', ['q' => 'Jane']));

    $response->assertOk()
        ->assertInertia(
            fn ($page) => $page
                ->component('Search/Index')
                ->has('query')
                ->has('type')
                ->has('results')
        );
});

test('search page can filter by type', function () {
    $this->actingAs(User::factory()->create());

    $response = $this->get(route('search.index', ['q' => 'test', 'type' => 'users']));

    $response->assertOk()
        ->assertInertia(
            fn ($page) => $page
                ->component('Search/Index')
                ->where('type', 'users')
        );
});
