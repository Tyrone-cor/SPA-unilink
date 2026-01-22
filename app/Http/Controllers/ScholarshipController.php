<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreScholarshipRequest;
use App\Http\Requests\UpdateScholarshipRequest;
use App\Models\Scholarship;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ScholarshipController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): Response
    {
        $query = Scholarship::with('creator')
            ->active()
            ->notExpired();

        // Search functionality
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('provider', 'like', "%{$search}%");
            });
        }

        // Filter by amount range
        if ($request->filled('min_amount')) {
            $query->where('amount', '>=', $request->min_amount);
        }
        if ($request->filled('max_amount')) {
            $query->where('amount', '<=', $request->max_amount);
        }

        // Filter by deadline
        if ($request->filled('deadline_filter')) {
            switch ($request->deadline_filter) {
                case 'this_month':
                    $query->whereMonth('deadline', now()->month)
                        ->whereYear('deadline', now()->year);
                    break;
                case 'next_month':
                    $query->whereMonth('deadline', now()->addMonth()->month)
                        ->whereYear('deadline', now()->addMonth()->year);
                    break;
                case 'this_year':
                    $query->whereYear('deadline', now()->year);
                    break;
            }
        }

        $scholarships = $query->orderBy('deadline', 'asc')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('scholarships/index', [
            'scholarships' => $scholarships,
            'filters' => [
                'search' => $request->search,
                'min_amount' => $request->min_amount,
                'max_amount' => $request->max_amount,
                'deadline_filter' => $request->deadline_filter,
            ],
            'canCreate' => $request->user()->hasManagementAccess(),
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create(): Response
    {
        $this->authorizeManagement();

        return Inertia::render('scholarships/create');
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreScholarshipRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $validated['created_by'] = auth()->id();
        $validated['status'] = 'active';

        // Convert arrays to proper format
        if (isset($validated['eligibility_criteria'])) {
            $validated['eligibility_criteria'] = array_filter($validated['eligibility_criteria']);
        }
        if (isset($validated['required_documents'])) {
            $validated['required_documents'] = array_filter($validated['required_documents']);
        }

        $scholarship = Scholarship::create($validated);

        return redirect()->route('scholarships.show', $scholarship)
            ->with('success', 'Scholarship created successfully!');
    }

    /**
     * Display the specified resource.
     */
    public function show(Scholarship $scholarship): Response
    {
        $scholarship->load(['creator']);

        return Inertia::render('scholarships/show', [
            'scholarship' => $scholarship,
            'canManage' => $this->canManageScholarship($scholarship),
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Scholarship $scholarship): Response
    {
        // Check if user can edit this scholarship
        if (! $this->canManageScholarship($scholarship)) {
            abort(403, 'Unauthorized to edit this scholarship.');
        }

        return Inertia::render('scholarships/edit', [
            'scholarship' => $scholarship,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateScholarshipRequest $request, Scholarship $scholarship): RedirectResponse
    {
        $validated = $request->validated();

        // Convert arrays to proper format
        if (isset($validated['eligibility_criteria'])) {
            $validated['eligibility_criteria'] = array_filter($validated['eligibility_criteria']);
        }
        if (isset($validated['required_documents'])) {
            $validated['required_documents'] = array_filter($validated['required_documents']);
        }

        $scholarship->update($validated);

        return redirect()->route('scholarships.show', $scholarship)
            ->with('success', 'Scholarship updated successfully!');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Scholarship $scholarship): RedirectResponse
    {
        // Check if user can delete this scholarship
        if (! $this->canManageScholarship($scholarship)) {
            abort(403, 'Unauthorized to delete this scholarship.');
        }

        $scholarship->delete();

        return redirect()->route('scholarships.index')
            ->with('success', 'Scholarship deleted successfully!');
    }

    /**
     * Check if user can manage scholarship
     */
    private function canManageScholarship(Scholarship $scholarship): bool
    {
        $user = auth()->user();

        // Admins can manage any scholarship
        if ($user->isAdmin()) {
            return true;
        }

        // Scholarship creator can manage
        if ($scholarship->created_by === $user->id) {
            return true;
        }

        // Organization officers can manage if they have management access
        if ($user->hasManagementAccess()) {
            return true;
        }

        return false;
    }

    /**
     * Check if current user has management access
     */
    private function authorizeManagement(): void
    {
        if (! auth()->user()->hasManagementAccess()) {
            abort(403, 'Unauthorized to manage scholarships.');
        }
    }

    /**
     * Redirect numeric ID-based URL to slug-based URL
     */
    public function redirectToSlug(int $id): RedirectResponse
    {
        $scholarship = Scholarship::findOrFail($id);

        return redirect()->route('scholarships.show', $scholarship->slug, 301);
    }

    /**
     * Redirect numeric ID-based edit URL to slug-based URL
     */
    public function redirectToSlugEdit(int $id): RedirectResponse
    {
        $scholarship = Scholarship::findOrFail($id);

        return redirect()->route('scholarships.edit', $scholarship->slug, 301);
    }
}
