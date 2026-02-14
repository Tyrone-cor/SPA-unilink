<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Admin\AuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $query = User::query()
            ->with(['school:id,name', 'roles:id,name,slug,color']);

        // Search
        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('student_id', 'like', "%{$search}%");
            });
        }

        // Filter by role
        if ($role = $request->string('role')->trim()->toString()) {
            $query->where('role', $role);
        }

        // Filter by status (verified/unverified)
        if ($request->has('verified')) {
            $verified = $request->boolean('verified');
            $query->when($verified, fn ($q) => $q->whereNotNull('email_verified_at'))
                ->when(! $verified, fn ($q) => $q->whereNull('email_verified_at'));
        }

        // Filter by 2FA status
        if ($request->has('two_factor')) {
            $twoFactor = $request->boolean('two_factor');
            $query->when($twoFactor, fn ($q) => $q->whereNotNull('two_factor_confirmed_at'))
                ->when(! $twoFactor, fn ($q) => $q->whereNull('two_factor_confirmed_at'));
        }

        // Sorting
        $sortField = $request->get('sort', 'created_at');
        $sortDir = $request->get('direction', 'desc');
        $allowedSorts = ['name', 'email', 'role', 'created_at', 'updated_at'];
        if (in_array($sortField, $allowedSorts, true)) {
            $query->orderBy($sortField, $sortDir === 'asc' ? 'asc' : 'desc');
        }

        $users = $query->paginate(20)->withQueryString();

        // Transform avatar URLs
        $users->through(function ($user) {
            if ($user->avatar) {
                $user->avatar = \Storage::disk('public')->url($user->avatar);
            }

            return $user;
        });

        return Inertia::render('admin/Users/Index', [
            'users' => $users,
            'filters' => $request->only(['search', 'role', 'verified', 'two_factor', 'sort', 'direction']),
        ]);
    }

    public function show(int $userId): Response
    {
        $user = User::with([
            'school:id,name',
            'campusRelation:id,name',
            'roles:id,name,slug,color',
            'organizations:id,name,slug,logo',
            'groups:id,name,slug,logo',
        ])->findOrFail($userId);

        // Transform avatar URL
        if ($user->avatar) {
            $user->avatar = \Storage::disk('public')->url($user->avatar);
        }

        // Transform organization and group logos
        $user->organizations->each(function ($org) {
            if ($org->logo) {
                $org->logo = \Storage::disk('public')->url($org->logo);
            }
        });
        $user->groups->each(function ($group) {
            if ($group->logo) {
                $group->logo = \Storage::disk('public')->url($group->logo);
            }
        });

        return Inertia::render('admin/Users/Show', [
            'user' => $user,
            'stats' => [
                'totalPosts' => $user->posts()->count(),
                'totalConnections' => $user->connections()->count(),
                'totalOrganizations' => $user->organizations()->count(),
                'totalGroups' => $user->groups()->count(),
            ],
        ]);
    }

    public function edit(int $userId): Response
    {
        $user = User::with(['roles:id,name,slug,color'])->findOrFail($userId);

        // Transform avatar URL
        if ($user->avatar) {
            $user->avatar = \Storage::disk('public')->url($user->avatar);
        }

        return Inertia::render('admin/Users/Edit', [
            'user' => $user,
            'availableRoles' => \App\Models\Role::where('is_active', true)->get(['id', 'name', 'slug', 'color']),
        ]);
    }

    public function update(Request $request, int $userId): RedirectResponse
    {
        $user = User::findOrFail($userId);
        $oldValues = $user->only(['name', 'email', 'role', 'bio']);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'role' => ['required', 'string', 'in:student,teacher,admin'],
            'bio' => ['nullable', 'string', 'max:500'],
            'enrollment_status' => ['nullable', 'string'],
        ]);

        $user->update($validated);

        // Sync RBAC roles if provided
        if ($request->has('role_ids')) {
            $request->validate(['role_ids' => ['array'], 'role_ids.*' => ['integer', 'exists:roles,id']]);
            $user->roles()->sync($request->input('role_ids', []));
        }

        AuditService::logUpdate($user, "Updated user: {$user->name}", $oldValues);

        return back()->with('success', 'User updated successfully.');
    }

    public function destroy(int $userId): RedirectResponse
    {
        $user = User::findOrFail($userId);

        if ($user->id === auth()->id()) {
            return back()->with('error', 'You cannot delete your own account.');
        }

        AuditService::logDelete($user, "Deleted user: {$user->name}");

        $user->delete();

        return redirect()->route('admin.users.index')->with('success', 'User deleted successfully.');
    }

    public function suspend(Request $request, int $userId): RedirectResponse
    {
        $user = User::findOrFail($userId);

        $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $user->update([
            'suspended_at' => now(),
            'suspension_reason' => $request->input('reason'),
        ]);

        AuditService::logUpdate(
            $user,
            "Suspended user: {$user->name}".($request->reason ? " - Reason: {$request->reason}" : ''),
        );

        return back()->with('success', 'User suspended successfully.');
    }

    public function restore(int $userId): RedirectResponse
    {
        $user = User::findOrFail($userId);
        $user->update([
            'suspended_at' => null,
            'suspension_reason' => null,
        ]);

        AuditService::logUpdate($user, "Restored user: {$user->name}");

        return back()->with('success', 'User restored successfully.');
    }
}
