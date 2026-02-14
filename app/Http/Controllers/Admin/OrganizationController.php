<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Services\Admin\AuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Organization::query()
            ->with(['creator:id,name,username,avatar', 'school:id,name']);

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        $sortField = $request->get('sort', 'created_at');
        $sortDir = $request->get('direction', 'desc');
        $allowedSorts = ['name', 'status', 'created_at'];
        if (in_array($sortField, $allowedSorts, true)) {
            $query->orderBy($sortField, $sortDir === 'asc' ? 'asc' : 'desc');
        }

        $organizations = $query->withCount('members')->paginate(20)->withQueryString();

        // Transform logo and avatar URLs
        $organizations->through(function ($org) {
            if ($org->logo) {
                $org->logo = \Storage::disk('public')->url($org->logo);
            }
            if ($org->cover_image) {
                $org->cover_image = \Storage::disk('public')->url($org->cover_image);
            }
            if ($org->creator && $org->creator->avatar) {
                $org->creator->avatar = \Storage::disk('public')->url($org->creator->avatar);
            }

            return $org;
        });

        return Inertia::render('admin/Organizations/Index', [
            'organizations' => $organizations,
            'filters' => $request->only(['search', 'status', 'sort', 'direction']),
        ]);
    }

    public function show(int $id): Response
    {
        $organization = Organization::with([
            'creator:id,name,username,avatar',
            'school:id,name',
            'campus:id,name',
        ])
            ->withCount(['members', 'posts', 'followers'])
            ->findOrFail($id);

        // Transform image URLs
        if ($organization->logo) {
            $organization->logo = \Storage::disk('public')->url($organization->logo);
        }
        if ($organization->cover_image) {
            $organization->cover_image = \Storage::disk('public')->url($organization->cover_image);
        }
        if ($organization->creator && $organization->creator->avatar) {
            $organization->creator->avatar = \Storage::disk('public')->url($organization->creator->avatar);
        }

        return Inertia::render('admin/Organizations/Show', ['organization' => $organization]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $organization = Organization::findOrFail($id);
        $oldValues = $organization->only(['name', 'status']);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'description' => ['sometimes', 'string'],
            'status' => ['sometimes', 'string', 'in:active,inactive,suspended'],
        ]);

        $organization->update($validated);

        AuditService::logUpdate($organization, "Updated organization: {$organization->name}", $oldValues);

        return back()->with('success', 'Organization updated successfully.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $organization = Organization::findOrFail($id);

        AuditService::logDelete($organization, "Deleted organization: {$organization->name}");

        $organization->delete();

        return redirect()->route('admin.organizations.index')->with('success', 'Organization deleted successfully.');
    }
}
