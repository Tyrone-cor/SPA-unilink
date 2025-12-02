<?php

use App\Models\Group;
use App\Models\User;

uses(\Illuminate\Foundation\Testing\RefreshDatabase::class);

beforeEach(function () {
    // Create a test user
    $this->user = User::factory()->withoutTwoFactor()->create();
});

describe('Group Index', function () {
    it('displays the groups index page for authenticated users', function () {
        $response = $this->actingAs($this->user)->get('/groups');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('groups/Index'));
    });

    it('redirects unauthenticated users to login', function () {
        $response = $this->get('/groups');

        $response->assertRedirect('/login');
    });

    it('displays groups in the index', function () {
        $group = Group::factory()->create();

        $response = $this->actingAs($this->user)->get('/groups');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('groups/Index')
            ->has('groups.data')
        );
    });
});

describe('Group Show', function () {
    it('displays a public group to authenticated users', function () {
        $group = Group::factory()->create(['visibility' => 'public']);

        $response = $this->actingAs($this->user)->get("/groups/{$group->slug}");

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('groups/Show')
            ->has('group')
        );
    });

    it('restricts private group access to non-members', function () {
        $group = Group::factory()->private()->create();

        $response = $this->actingAs($this->user)->get("/groups/{$group->slug}");

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('groups/Show')
            ->where('isPrivateGroupNonMember', true)
        );
    });

    it('allows private group access to members', function () {
        $group = Group::factory()->private()->create();
        $group->members()->attach($this->user->id, [
            'role' => 'member',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->get("/groups/{$group->slug}");

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('groups/Show')
            ->where('isPrivateGroupNonMember', false)
        );
    });
});

describe('Group Creation', function () {
    it('displays the create group page', function () {
        $response = $this->actingAs($this->user)->get('/groups/create');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('groups/Create'));
    });

    it('allows users to create a group', function () {
        $response = $this->actingAs($this->user)->post('/groups', [
            'name' => 'Test Group',
            'description' => 'A test group description',
            'visibility' => 'public',
            'post_approval' => 'none',
            'allow_file_sharing' => true,
            'max_file_size_mb' => 10,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('groups', [
            'name' => 'Test Group',
            'created_by' => $this->user->id,
        ]);
    });

    it('validates required fields when creating a group', function () {
        $response = $this->actingAs($this->user)->post('/groups', []);

        $response->assertSessionHasErrors(['name', 'visibility']);
    });

    it('auto-adds creator as admin member', function () {
        $this->actingAs($this->user)->post('/groups', [
            'name' => 'Test Group',
            'description' => 'Test',
            'visibility' => 'public',
            'post_approval' => 'none',
            'allow_file_sharing' => true,
            'max_file_size_mb' => 10,
        ]);

        $group = Group::where('name', 'Test Group')->first();

        $this->assertDatabaseHas('group_members', [
            'group_id' => $group->id,
            'user_id' => $this->user->id,
            'role' => 'admin',
            'status' => 'active',
        ]);
    });
});

describe('Group Editing', function () {
    it('displays the edit page for group admin', function () {
        $group = Group::factory()->createdBy($this->user)->create();
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->get("/groups/{$group->slug}/edit");

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('groups/Edit'));
    });

    it('denies edit access to non-admin members', function () {
        $owner = User::factory()->withoutTwoFactor()->create();
        $group = Group::factory()->createdBy($owner)->create();
        $group->members()->attach($owner->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);
        $group->members()->attach($this->user->id, [
            'role' => 'member',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->get("/groups/{$group->slug}/edit");

        $response->assertForbidden();
    });

    it('allows admin to update group', function () {
        $group = Group::factory()->createdBy($this->user)->create();
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->put("/groups/{$group->slug}", [
            'name' => 'Updated Name',
            'description' => 'Updated description',
            'visibility' => 'private',
            'post_approval' => 'required',
            'allow_file_sharing' => false,
            'max_file_size_mb' => 5,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('groups', [
            'id' => $group->id,
            'name' => 'Updated Name',
            'visibility' => 'private',
        ]);
    });
});

describe('Group Deletion', function () {
    it('allows creator to delete group', function () {
        $group = Group::factory()->createdBy($this->user)->create();
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->delete("/groups/{$group->slug}");

        $response->assertRedirect('/groups');
        $this->assertDatabaseMissing('groups', ['id' => $group->id]);
    });

    it('denies deletion to non-creators', function () {
        $owner = User::factory()->withoutTwoFactor()->create();
        $group = Group::factory()->createdBy($owner)->create();
        $group->members()->attach($owner->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->delete("/groups/{$group->slug}");

        $response->assertForbidden();
    });
});

describe('Group Membership', function () {
    it('allows users to join public groups', function () {
        $owner = User::factory()->withoutTwoFactor()->create();
        $group = Group::factory()->createdBy($owner)->create(['visibility' => 'public']);
        $group->members()->attach($owner->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->post("/groups/{$group->slug}/join");

        $response->assertRedirect();
        $this->assertDatabaseHas('group_members', [
            'group_id' => $group->id,
            'user_id' => $this->user->id,
            'status' => 'active',
        ]);
    });

    it('creates pending membership for private groups', function () {
        $owner = User::factory()->withoutTwoFactor()->create();
        $group = Group::factory()->createdBy($owner)->private()->create();
        $group->members()->attach($owner->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->post("/groups/{$group->slug}/join");

        $response->assertRedirect();
        $this->assertDatabaseHas('group_members', [
            'group_id' => $group->id,
            'user_id' => $this->user->id,
            'status' => 'pending',
        ]);
    });

    it('allows members to leave groups', function () {
        $owner = User::factory()->withoutTwoFactor()->create();
        $group = Group::factory()->createdBy($owner)->create();
        $group->members()->attach($owner->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);
        $group->members()->attach($this->user->id, [
            'role' => 'member',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->delete("/groups/{$group->slug}/leave");

        $response->assertRedirect();
        $this->assertDatabaseMissing('group_members', [
            'group_id' => $group->id,
            'user_id' => $this->user->id,
        ]);
    });

    it('prevents the only admin from leaving', function () {
        $group = Group::factory()->createdBy($this->user)->create();
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->delete("/groups/{$group->slug}/leave");

        $response->assertSessionHasErrors();
    });
});

describe('Group Members Management', function () {
    it('displays members page for admins', function () {
        $group = Group::factory()->createdBy($this->user)->create();
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->get("/groups/{$group->slug}/members");

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('groups/Members'));
    });

    it('denies members page access to regular members', function () {
        $owner = User::factory()->withoutTwoFactor()->create();
        $group = Group::factory()->createdBy($owner)->create();
        $group->members()->attach($owner->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);
        $group->members()->attach($this->user->id, [
            'role' => 'member',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->get("/groups/{$group->slug}/members");

        $response->assertForbidden();
    });

    it('allows admins to approve pending members', function () {
        $group = Group::factory()->createdBy($this->user)->private()->create();
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $pendingUser = User::factory()->withoutTwoFactor()->create();
        $group->members()->attach($pendingUser->id, [
            'role' => 'member',
            'status' => 'pending',
        ]);

        $response = $this->actingAs($this->user)->put("/groups/{$group->slug}/members/{$pendingUser->id}", [
            'action' => 'approve',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('group_members', [
            'group_id' => $group->id,
            'user_id' => $pendingUser->id,
            'status' => 'active',
        ]);
    });

    it('allows admins to update member roles', function () {
        $group = Group::factory()->createdBy($this->user)->create();
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $member = User::factory()->withoutTwoFactor()->create();
        $group->members()->attach($member->id, [
            'role' => 'member',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->put("/groups/{$group->slug}/members/{$member->id}", [
            'action' => 'update_role',
            'role' => 'moderator',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('group_members', [
            'group_id' => $group->id,
            'user_id' => $member->id,
            'role' => 'moderator',
        ]);
    });

    it('allows admins to remove members', function () {
        $group = Group::factory()->createdBy($this->user)->create();
        $group->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $member = User::factory()->withoutTwoFactor()->create();
        $group->members()->attach($member->id, [
            'role' => 'member',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $response = $this->actingAs($this->user)->delete("/groups/{$group->slug}/members/{$member->id}");

        $response->assertRedirect();
        $this->assertDatabaseMissing('group_members', [
            'group_id' => $group->id,
            'user_id' => $member->id,
        ]);
    });
});

describe('My Groups', function () {
    it('displays my groups page', function () {
        $response = $this->actingAs($this->user)->get('/groups/my');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('groups/My'));
    });

    it('shows only groups user is a member of', function () {
        $myGroup = Group::factory()->createdBy($this->user)->create();
        $myGroup->members()->attach($this->user->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $otherGroup = Group::factory()->create();

        $response = $this->actingAs($this->user)->get('/groups/my');

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('groups/My')
            ->has('groups.data', 1)
        );
    });
});
