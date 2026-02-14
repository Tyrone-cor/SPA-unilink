<?php

use App\Http\Controllers\Admin;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Admin Routes
|--------------------------------------------------------------------------
|
| Routes for the admin panel. Protected by admin, 2FA, and
| re-authentication middleware.
|
*/

// Re-authentication route (before full admin middleware)
Route::middleware(['auth', 'verified'])->prefix('admin')->group(function () {
    Route::get('/reauthenticate', [Admin\ReauthenticateController::class, 'show'])->name('admin.reauth');
    Route::post('/reauthenticate', [Admin\ReauthenticateController::class, 'store'])->name('admin.reauth.store');
});

// Full admin routes with all middleware
Route::middleware([
    'auth',
    'verified',
    'admin',
    'admin.2fa',
    'admin.reauth',
])->prefix('admin')->name('admin.')->group(function () {
    // Dashboard
    Route::get('/', Admin\DashboardController::class)->name('dashboard');

    // Analytics
    Route::get('/analytics', [Admin\AnalyticsController::class, 'index'])->name('analytics');
    Route::get('/analytics/export', [Admin\AnalyticsController::class, 'export'])->name('analytics.export');

    // Users
    Route::get('/users', [Admin\UserController::class, 'index'])->name('users.index');
    Route::get('/users/{user}', [Admin\UserController::class, 'show'])->name('users.show');
    Route::get('/users/{user}/edit', [Admin\UserController::class, 'edit'])->name('users.edit');
    Route::put('/users/{user}', [Admin\UserController::class, 'update'])->name('users.update');
    Route::delete('/users/{user}', [Admin\UserController::class, 'destroy'])->name('users.destroy');
    Route::post('/users/{user}/suspend', [Admin\UserController::class, 'suspend'])->name('users.suspend');
    Route::post('/users/{user}/restore', [Admin\UserController::class, 'restore'])->name('users.restore');

    // Posts
    Route::get('/posts', [Admin\PostController::class, 'index'])->name('posts.index');
    Route::get('/posts/{uuid}', [Admin\PostController::class, 'show'])->name('posts.show');
    Route::put('/posts/{uuid}', [Admin\PostController::class, 'update'])->name('posts.update');
    Route::delete('/posts/{uuid}', [Admin\PostController::class, 'destroy'])->name('posts.destroy');

    // Organizations
    Route::get('/organizations', [Admin\OrganizationController::class, 'index'])->name('organizations.index');
    Route::get('/organizations/{organization}', [Admin\OrganizationController::class, 'show'])->name('organizations.show');
    Route::put('/organizations/{organization}', [Admin\OrganizationController::class, 'update'])->name('organizations.update');
    Route::delete('/organizations/{organization}', [Admin\OrganizationController::class, 'destroy'])->name('organizations.destroy');

    // Groups
    Route::get('/groups', [Admin\GroupController::class, 'index'])->name('groups.index');
    Route::get('/groups/{group}', [Admin\GroupController::class, 'show'])->name('groups.show');
    Route::put('/groups/{group}', [Admin\GroupController::class, 'update'])->name('groups.update');
    Route::delete('/groups/{group}', [Admin\GroupController::class, 'destroy'])->name('groups.destroy');

    // Scholarships
    Route::get('/scholarships', [Admin\ScholarshipController::class, 'index'])->name('scholarships.index');
    Route::get('/scholarships/{scholarship}', [Admin\ScholarshipController::class, 'show'])->name('scholarships.show');
    Route::put('/scholarships/{scholarship}', [Admin\ScholarshipController::class, 'update'])->name('scholarships.update');
    Route::delete('/scholarships/{scholarship}', [Admin\ScholarshipController::class, 'destroy'])->name('scholarships.destroy');

    // Moderation
    Route::get('/moderation', [Admin\ModerationController::class, 'index'])->name('moderation.index');
    Route::post('/moderation/org-requests/{id}/approve', [Admin\ModerationController::class, 'approveOrgRequest'])->name('moderation.org-requests.approve');
    Route::post('/moderation/org-requests/{id}/reject', [Admin\ModerationController::class, 'rejectOrgRequest'])->name('moderation.org-requests.reject');
    Route::post('/moderation/reports/{id}/dismiss', [Admin\ModerationController::class, 'dismissReport'])->name('moderation.reports.dismiss');

    // Audit Logs
    Route::get('/audit-logs', [Admin\AuditLogController::class, 'index'])->name('audit-logs.index');
    Route::get('/audit-logs/{log}', [Admin\AuditLogController::class, 'show'])->name('audit-logs.show');

    // Roles & Permissions
    Route::get('/roles', [Admin\RoleController::class, 'index'])->name('roles.index');
    Route::post('/roles', [Admin\RoleController::class, 'store'])->name('roles.store');
    Route::put('/roles/{role}', [Admin\RoleController::class, 'update'])->name('roles.update');
    Route::delete('/roles/{role}', [Admin\RoleController::class, 'destroy'])->name('roles.destroy');

    // System Settings
    Route::get('/settings', [Admin\SystemSettingController::class, 'index'])->name('settings.index');
    Route::put('/settings', [Admin\SystemSettingController::class, 'update'])->name('settings.update');
});
