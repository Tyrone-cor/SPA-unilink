<?php

use App\Models\AuditLog;
use App\Models\OrganizationRequest;
use App\Models\Post;
use App\Models\ReportedPost;
use App\Models\Role;
use App\Models\SystemSetting;
use App\Models\User;

/*
|--------------------------------------------------------------------------
| Admin Moderation, Roles, Settings & Audit Log Tests
|--------------------------------------------------------------------------
*/

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->actingAs($this->admin)
        ->withSession(['auth.admin_password_confirmed_at' => time()]);
});

// ─── Moderation ───────────────────────────────────────────────────

it('loads the moderation page', function () {
    $this->get(route('admin.moderation.index'))
        ->assertSuccessful();
});

it('approves an organization request', function () {
    $user = User::factory()->create();
    $request = OrganizationRequest::create([
        'user_id' => $user->id,
        'organization_name' => 'Test Org',
        'description' => 'A test organization',
        'status' => 'pending',
    ]);

    $this->post(route('admin.moderation.org-requests.approve', $request->id))
        ->assertRedirect();

    expect($request->fresh()->status)->toBe('approved');
});

it('rejects an organization request with notes', function () {
    $user = User::factory()->create();
    $request = OrganizationRequest::create([
        'user_id' => $user->id,
        'organization_name' => 'Test Org',
        'description' => 'A test organization',
        'status' => 'pending',
    ]);

    $this->post(route('admin.moderation.org-requests.reject', $request->id), [
        'notes' => 'Insufficient documentation provided.',
    ])->assertRedirect();

    expect($request->fresh()->status)->toBe('rejected');
});

it('dismisses a reported post', function () {
    $user = User::factory()->create();
    $post = Post::factory()->create(['user_id' => $user->id]);

    $report = ReportedPost::create([
        'post_id' => $post->id,
        'user_id' => $user->id,
        'reason' => 'spam',
        'description' => 'This is spam content',
    ]);
    $reportId = $report->id;

    $this->post(route('admin.moderation.reports.dismiss', $reportId))
        ->assertRedirect();

    $this->assertDatabaseMissing('reported_posts', ['id' => $reportId]);
});

// ─── Roles & Permissions ─────────────────────────────────────────

it('lists roles', function () {
    Role::create([
        'name' => 'Editor',
        'slug' => 'editor',
        'description' => 'Can edit content',
        'is_system' => false,
        'is_active' => true,
    ]);

    $this->get(route('admin.roles.index'))
        ->assertSuccessful();
});

it('creates a new role', function () {
    $this->post(route('admin.roles.store'), [
        'name' => 'Moderator',
        'slug' => 'moderator',
        'description' => 'Can moderate content',
        'color' => '#3b82f6',
        'permissions' => [],
    ])->assertRedirect();

    $this->assertDatabaseHas('roles', ['slug' => 'moderator']);
});

it('updates a role', function () {
    $role = Role::create([
        'name' => 'Editor',
        'slug' => 'editor',
        'description' => 'Can edit',
        'is_system' => false,
        'is_active' => true,
    ]);

    $this->put(route('admin.roles.update', $role->id), [
        'name' => 'Senior Editor',
        'slug' => 'editor',
        'description' => 'Can edit everything',
        'color' => '#ef4444',
        'permissions' => [],
    ])->assertRedirect();

    expect($role->fresh()->name)->toBe('Senior Editor');
});

it('deletes a non-system role', function () {
    $role = Role::create([
        'name' => 'Temp Role',
        'slug' => 'temp-role',
        'description' => 'Temporary',
        'is_system' => false,
        'is_active' => true,
    ]);
    $roleId = $role->id;

    $this->delete(route('admin.roles.destroy', $roleId))
        ->assertRedirect();

    $this->assertDatabaseMissing('roles', ['id' => $roleId]);
});

it('prevents deletion of system roles', function () {
    $role = Role::create([
        'name' => 'Admin',
        'slug' => 'admin',
        'description' => 'System admin role',
        'is_system' => true,
        'is_active' => true,
    ]);

    $this->delete(route('admin.roles.destroy', $role->id))
        ->assertRedirect();

    $this->assertDatabaseHas('roles', ['id' => $role->id]);
});

// ─── System Settings ─────────────────────────────────────────────

it('loads the settings page', function () {
    SystemSetting::create([
        'key' => 'site_name',
        'value' => 'UniLink',
        'group' => 'general',
        'type' => 'string',
        'description' => 'The site name',
    ]);

    $this->get(route('admin.settings.index'))
        ->assertSuccessful();
});

it('updates system settings', function () {
    SystemSetting::create([
        'key' => 'site_name',
        'value' => 'UniLink',
        'group' => 'general',
        'type' => 'string',
        'description' => 'The site name',
    ]);

    $this->put(route('admin.settings.update'), [
        'settings' => [
            ['key' => 'site_name', 'value' => 'Updated UniLink'],
        ],
    ])->assertRedirect();

    expect(SystemSetting::getValue('site_name'))->toBe('Updated UniLink');
});

// ─── Audit Logs ──────────────────────────────────────────────────

it('lists audit logs', function () {
    AuditLog::create([
        'user_id' => $this->admin->id,
        'action' => 'created',
        'model_type' => 'App\\Models\\User',
        'model_id' => 1,
        'description' => 'Created a user',
        'ip_address' => '127.0.0.1',
    ]);

    $this->get(route('admin.audit-logs.index'))
        ->assertSuccessful();
});

it('shows an audit log detail', function () {
    $log = AuditLog::create([
        'user_id' => $this->admin->id,
        'action' => 'updated',
        'model_type' => 'App\\Models\\User',
        'model_id' => 1,
        'description' => 'Updated a user',
        'old_values' => ['name' => 'Old Name'],
        'new_values' => ['name' => 'New Name'],
        'ip_address' => '127.0.0.1',
    ]);

    $this->get(route('admin.audit-logs.show', $log->id))
        ->assertSuccessful();
});

it('prevents audit log deletion', function () {
    $log = AuditLog::create([
        'user_id' => $this->admin->id,
        'action' => 'created',
        'model_type' => 'App\\Models\\User',
        'model_id' => 1,
        'description' => 'Created a user',
        'ip_address' => '127.0.0.1',
    ]);

    // Direct delete should be blocked by model boot event
    $result = $log->delete();
    expect($result)->toBeFalse();
    $this->assertDatabaseHas('audit_logs', ['id' => $log->id]);
});

it('prevents audit log updates', function () {
    $log = AuditLog::create([
        'user_id' => $this->admin->id,
        'action' => 'created',
        'model_type' => 'App\\Models\\User',
        'model_id' => 1,
        'description' => 'Original description',
        'ip_address' => '127.0.0.1',
    ]);

    // Direct update should be blocked by model boot event
    $log->description = 'Tampered description';
    $log->save();

    expect($log->fresh()->description)->toBe('Original description');
});

// ─── Analytics Export ─────────────────────────────────────────────

it('exports analytics as xlsx download', function () {
    $this->get(route('admin.analytics.export', ['format' => 'xlsx', 'days' => 30]))
        ->assertSuccessful()
        ->assertDownload();
});

it('exports analytics as csv download', function () {
    $this->get(route('admin.analytics.export', ['format' => 'csv', 'days' => 30]))
        ->assertSuccessful()
        ->assertDownload();
});

it('exports analytics as pdf download', function () {
    $this->get(route('admin.analytics.export', ['format' => 'pdf', 'days' => 30]))
        ->assertSuccessful()
        ->assertDownload();
});

it('validates export format parameter', function () {
    $this->get(route('admin.analytics.export', ['format' => 'json']))
        ->assertSessionHasErrors('format');
});

it('validates export days parameter', function () {
    $this->get(route('admin.analytics.export', ['format' => 'xlsx', 'days' => 1]))
        ->assertSessionHasErrors('days');
});

it('requires format parameter for export', function () {
    $this->get(route('admin.analytics.export'))
        ->assertSessionHasErrors('format');
});
