<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Group;
use App\Services\Admin\AuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GroupController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Group::query()
            ->with(['creator:id,name,username,avatar', 'organization:id,name']);

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        if ($visibility = $request->string('visibility')->trim()->toString()) {
            $query->where('visibility', $visibility);
        }

        $sortField = $request->get('sort', 'created_at');
        $sortDir = $request->get('direction', 'desc');
        $allowedSorts = ['name', 'status', 'visibility', 'created_at'];
        if (in_array($sortField, $allowedSorts, true)) {
            $query->orderBy($sortField, $sortDir === 'asc' ? 'asc' : 'desc');
        }

        $groups = $query->withCount('members')->paginate(20)->withQueryString();

        // Transform logo and avatar URLs
        $groups->through(function ($group) {
            if ($group->logo) {
                $group->logo = \Storage::disk('public')->url($group->logo);
            }
            if ($group->cover_image) {
                $group->cover_image = \Storage::disk('public')->url($group->cover_image);
            }
            if ($group->creator && $group->creator->avatar) {
                $group->creator->avatar = \Storage::disk('public')->url($group->creator->avatar);
            }

            return $group;
        });

        return Inertia::render('admin/Groups/Index', [
            'groups' => $groups,
            'filters' => $request->only(['search', 'status', 'visibility', 'sort', 'direction']),
        ]);
    }

    public function show(int $id): Response
    {
        $group = Group::with([
            'creator:id,name,username,avatar',
            'organization:id,name',
        ])
            ->withCount(['members', 'posts'])
            ->findOrFail($id);

        // Transform image URLs
        if ($group->logo) {
            $group->logo = \Storage::disk('public')->url($group->logo);
        }
        if ($group->cover_image) {
            $group->cover_image = \Storage::disk('public')->url($group->cover_image);
        }
        if ($group->creator && $group->creator->avatar) {
            $group->creator->avatar = \Storage::disk('public')->url($group->creator->avatar);
        }

        return Inertia::render('admin/Groups/Show', ['group' => $group]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $group = Group::findOrFail($id);
        $oldValues = $group->only(['name', 'status', 'visibility']);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'string'],
            'status' => ['sometimes', 'string', 'in:active,inactive,suspended'],
            'visibility' => ['sometimes', 'string', 'in:public,private'],
        ]);

        $group->update($validated);

        AuditService::logUpdate($group, "Updated group: {$group->name}", $oldValues);

        return back()->with('success', 'Group updated successfully.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $group = Group::findOrFail($id);

        AuditService::logDelete($group, "Deleted group: {$group->name}");

        $group->delete();

        return redirect()->route('admin.groups.index')->with('success', 'Group deleted successfully.');
    }
}
