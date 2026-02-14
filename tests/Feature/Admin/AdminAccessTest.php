<?php

use App\Models\User;

/*
|--------------------------------------------------------------------------
| Admin Access Control Tests
|--------------------------------------------------------------------------
|
| These tests verify that admin routes are properly protected by
| the admin, 2FA, and re-authentication middleware chain.
|
*/

/**
 * Helper to create a fully authenticated admin session.
 */
function authenticatedAdmin(): User
{
    $admin = User::factory()->admin()->create();
    test()->actingAs($admin)
        ->withSession(['auth.admin_password_confirmed_at' => time()]);

    return $admin;
}

// ─── Non-Admin Access ─────────────────────────────────────────────

it('denies non-admin users access to the admin dashboard', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get('/admin')
        ->assertForbidden();
});

it('denies non-admin users access to admin users index', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get('/admin/users')
        ->assertForbidden();
});

it('denies non-admin users access to admin analytics', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get('/admin/analytics')
        ->assertForbidden();
});

it('denies non-admin users access to admin roles', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get('/admin/roles')
        ->assertForbidden();
});

it('denies non-admin users access to admin settings', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get('/admin/settings')
        ->assertForbidden();
});

it('denies unauthenticated users access to admin routes', function () {
    $this->get('/admin')
        ->assertRedirect('/login');
});

// ─── 2FA Middleware ───────────────────────────────────────────────

it('redirects admin without 2FA to two-factor setup', function () {
    $admin = User::factory()->admin()->withoutTwoFactor()->create();

    $this->actingAs($admin)
        ->withSession(['auth.admin_password_confirmed_at' => time()])
        ->get('/admin')
        ->assertRedirect(route('two-factor.show'));
});

// ─── Re-authentication Middleware ─────────────────────────────────

it('redirects admin to reauthenticate when session expired', function () {
    $admin = User::factory()->admin()->create();

    // Session timestamp 2 hours ago (exceeds 30min timeout)
    $this->actingAs($admin)
        ->withSession(['auth.admin_password_confirmed_at' => time() - 7200])
        ->get('/admin')
        ->assertRedirect(route('admin.reauth'));
});

it('redirects admin to reauthenticate when session not set', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->get('/admin')
        ->assertRedirect(route('admin.reauth'));
});

// ─── Reauthentication Flow ────────────────────────────────────────

it('shows the reauthentication page to admins', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->get(route('admin.reauth'))
        ->assertSuccessful();
});

it('reauthenticates admin with correct password', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->post(route('admin.reauth.store'), [
            'password' => 'password',
        ])
        ->assertRedirect(route('admin.dashboard'));
});

it('rejects reauthentication with wrong password', function () {
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->post(route('admin.reauth.store'), [
            'password' => 'wrong-password',
        ])
        ->assertSessionHasErrors('password');
});

// ─── Admin Dashboard Access ───────────────────────────────────────

it('allows fully authenticated admin to access dashboard', function () {
    authenticatedAdmin();

    test()->get(route('admin.dashboard'))
        ->assertSuccessful();
});

it('allows fully authenticated admin to access analytics', function () {
    authenticatedAdmin();

    test()->get(route('admin.analytics'))
        ->assertSuccessful();
});

it('allows fully authenticated admin to access moderation', function () {
    authenticatedAdmin();

    test()->get(route('admin.moderation.index'))
        ->assertSuccessful();
});

it('allows fully authenticated admin to access audit logs', function () {
    authenticatedAdmin();

    test()->get(route('admin.audit-logs.index'))
        ->assertSuccessful();
});

it('allows fully authenticated admin to access roles', function () {
    authenticatedAdmin();

    test()->get(route('admin.roles.index'))
        ->assertSuccessful();
});

it('allows fully authenticated admin to access settings', function () {
    authenticatedAdmin();

    test()->get(route('admin.settings.index'))
        ->assertSuccessful();
});
