<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Scholarship;
use App\Services\Admin\AuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ScholarshipController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Scholarship::query()
            ->with(['creator:id,name,username,avatar']);

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('provider', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        $sortField = $request->get('sort', 'created_at');
        $sortDir = $request->get('direction', 'desc');
        $allowedSorts = ['title', 'provider', 'deadline', 'status', 'created_at'];
        if (in_array($sortField, $allowedSorts, true)) {
            $query->orderBy($sortField, $sortDir === 'asc' ? 'asc' : 'desc');
        }

        $scholarships = $query->paginate(20)->withQueryString();

        return Inertia::render('admin/Scholarships/Index', [
            'scholarships' => $scholarships,
            'filters' => $request->only(['search', 'status', 'sort', 'direction']),
        ]);
    }

    public function show(int $id): Response
    {
        $scholarship = Scholarship::with(['creator:id,name,username,avatar'])
            ->withCount(['comments', 'reactions'])
            ->findOrFail($id);

        return Inertia::render('admin/Scholarships/Show', ['scholarship' => $scholarship]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $scholarship = Scholarship::findOrFail($id);
        $oldValues = $scholarship->only(['title', 'status', 'visibility']);

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'status' => ['sometimes', 'string', 'in:active,inactive,expired'],
            'visibility' => ['sometimes', 'string', 'in:public,same_school_only'],
        ]);

        $scholarship->update($validated);

        AuditService::logUpdate($scholarship, "Updated scholarship: {$scholarship->title}", $oldValues);

        return back()->with('success', 'Scholarship updated successfully.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $scholarship = Scholarship::findOrFail($id);

        AuditService::logDelete($scholarship, "Deleted scholarship: {$scholarship->title}");

        $scholarship->delete();

        return redirect()->route('admin.scholarships.index')->with('success', 'Scholarship deleted successfully.');
    }
}
