<?php

use App\Models\Group;
use App\Models\Organization;
use App\Models\Post;
use App\Models\Scholarship;
use App\Models\User;

/*
|--------------------------------------------------------------------------
| Admin CRUD Operations Tests
|--------------------------------------------------------------------------
|
| Tests for admin CRUD operations across all managed entities:
| Users, Posts, Organizations, Groups, Scholarships.
|
*/

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->actingAs($this->admin)
        ->withSession(['auth.admin_password_confirmed_at' => time()]);
});

// ─── Users CRUD ───────────────────────────────────────────────────

it('lists users in admin panel', function () {
    User::factory()->count(3)->create();

    $this->get(route('admin.users.index'))
        ->assertSuccessful();
});

it('shows a user detail page', function () {
    $user = User::factory()->create();

    $this->get(route('admin.users.show', $user->id))
        ->assertSuccessful();
});

it('shows the user edit page', function () {
    $user = User::factory()->create();

    $this->get(route('admin.users.edit', $user->id))
        ->assertSuccessful();
});

it('updates a user via admin', function () {
    $user = User::factory()->create();

    $this->put(route('admin.users.update', $user->id), [
        'name' => 'Updated Name',
        'email' => $user->email,
        'role' => 'student',
    ])->assertSessionHasNoErrors()
        ->assertRedirect();

    expect($user->fresh()->name)->toBe('Updated Name');
});

it('deletes a user via admin', function () {
    $user = User::factory()->create();
    $userId = $user->id;

    $this->delete(route('admin.users.destroy', $userId))
        ->assertRedirect();

    $this->assertDatabaseMissing('users', ['id' => $userId]);
});

it('suspends a user via admin', function () {
    $user = User::factory()->create();

    $this->post(route('admin.users.suspend', $user->id), [
        'reason' => 'Violated community guidelines',
    ])->assertRedirect();

    expect($user->fresh()->suspended_at)->not->toBeNull();
});

it('restores a suspended user via admin', function () {
    $user = User::factory()->create([
        'suspended_at' => now(),
        'suspension_reason' => 'Test suspension',
    ]);

    $this->post(route('admin.users.restore', $user->id))
        ->assertRedirect();

    expect($user->fresh()->suspended_at)->toBeNull();
});

// ─── Posts CRUD ────────────────────────────────────────────────────

it('lists posts in admin panel', function () {
    Post::factory()->count(3)->create(['user_id' => $this->admin->id]);

    $this->get(route('admin.posts.index'))
        ->assertSuccessful();
});

it('shows a post detail page', function () {
    $post = Post::factory()->create(['user_id' => $this->admin->id]);

    $this->get(route('admin.posts.show', $post->uuid))
        ->assertSuccessful();
});

it('deletes a post via admin', function () {
    $post = Post::factory()->create(['user_id' => $this->admin->id]);
    $postId = $post->id;

    $this->delete(route('admin.posts.destroy', $post->uuid))
        ->assertRedirect();

    $this->assertDatabaseMissing('posts', ['id' => $postId]);
});

// ─── Organizations CRUD ───────────────────────────────────────────

it('lists organizations in admin panel', function () {
    Organization::factory()->count(3)->create(['user_id' => $this->admin->id]);

    $this->get(route('admin.organizations.index'))
        ->assertSuccessful();
})->skip(! class_exists('Database\Factories\OrganizationFactory'), 'OrganizationFactory not available');

it('shows an organization detail page', function () {
    $org = Organization::factory()->create(['user_id' => $this->admin->id]);

    $this->get(route('admin.organizations.show', $org->id))
        ->assertSuccessful();
})->skip(! class_exists('Database\Factories\OrganizationFactory'), 'OrganizationFactory not available');

it('deletes an organization via admin', function () {
    $org = Organization::factory()->create(['user_id' => $this->admin->id]);
    $orgId = $org->id;

    $this->delete(route('admin.organizations.destroy', $org->id))
        ->assertRedirect();

    $this->assertDatabaseMissing('organizations', ['id' => $orgId]);
})->skip(! class_exists('Database\Factories\OrganizationFactory'), 'OrganizationFactory not available');

// ─── Groups CRUD ──────────────────────────────────────────────────

it('lists groups in admin panel', function () {
    Group::factory()->count(3)->create(['created_by' => $this->admin->id]);

    $this->get(route('admin.groups.index'))
        ->assertSuccessful();
});

it('shows a group detail page', function () {
    $group = Group::factory()->create(['created_by' => $this->admin->id]);

    $this->get(route('admin.groups.show', $group->id))
        ->assertSuccessful();
});

it('deletes a group via admin', function () {
    $group = Group::factory()->create(['created_by' => $this->admin->id]);
    $groupId = $group->id;

    $this->delete(route('admin.groups.destroy', $group->id))
        ->assertRedirect();

    $this->assertDatabaseMissing('groups', ['id' => $groupId]);
});

// ─── Scholarships CRUD ────────────────────────────────────────────

it('lists scholarships in admin panel', function () {
    Scholarship::factory()->count(3)->create(['created_by' => $this->admin->id]);

    $this->get(route('admin.scholarships.index'))
        ->assertSuccessful();
});

it('shows a scholarship detail page', function () {
    $scholarship = Scholarship::factory()->create(['created_by' => $this->admin->id]);

    $this->get(route('admin.scholarships.show', $scholarship->id))
        ->assertSuccessful();
});

it('deletes a scholarship via admin', function () {
    $scholarship = Scholarship::factory()->create(['created_by' => $this->admin->id]);
    $scholarshipId = $scholarship->id;

    $this->delete(route('admin.scholarships.destroy', $scholarship->id))
        ->assertRedirect();

    $this->assertDatabaseMissing('scholarships', ['id' => $scholarshipId]);
});
