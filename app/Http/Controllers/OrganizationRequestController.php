<?php

namespace App\Http\Controllers;

use App\Http\Requests\Organization\StoreOrganizationRequestFormRequest;
use App\Models\OrganizationRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $requests = $user->organizationRequests()
            ->with(['reviewer:id,name', 'createdOrganization:id,name,slug'])
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        $requests->getCollection()->transform(function ($req) {
            $req->proof_document_url = $req->proof_document ? Storage::disk('public')->url($req->proof_document) : null;

            return $req;
        });

        return Inertia::render('organizations/requests/Index', [
            'requests' => $requests,
        ]);
    }

    public function create(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        $pendingRequest = $user->organizationRequests()->pending()->first();

        if ($pendingRequest) {
            return redirect()->route('organization-requests.show', $pendingRequest)
                ->with('info', 'You already have a pending organization request.');
        }

        return Inertia::render('organizations/requests/Create');
    }

    public function store(StoreOrganizationRequestFormRequest $request): RedirectResponse
    {
        $user = $request->user();

        if ($user->organizationRequests()->pending()->exists()) {
            return back()->withErrors(['organization_name' => 'You already have a pending organization request.']);
        }

        $validated = $request->validated();

        if ($request->hasFile('proof_document')) {
            $validated['proof_document'] = $request->file('proof_document')
                ->store('organization-requests/proofs', 'public');
        }

        $validated['user_id'] = $user->id;

        $organizationRequest = OrganizationRequest::create($validated);

        return redirect()->route('organization-requests.show', $organizationRequest)
            ->with('success', 'Your organization request has been submitted successfully! You will be notified once it is reviewed.');
    }

    public function show(OrganizationRequest $organizationRequest): Response|RedirectResponse
    {
        $user = auth()->user();

        if ($organizationRequest->user_id !== $user->id) {
            abort(403, 'Unauthorized access to organization request.');
        }

        $organizationRequest->load(['reviewer:id,name', 'createdOrganization:id,name,slug']);
        $organizationRequest->proof_document_url = $organizationRequest->proof_document
            ? Storage::disk('public')->url($organizationRequest->proof_document)
            : null;

        return Inertia::render('organizations/requests/Show', [
            'organizationRequest' => $organizationRequest,
        ]);
    }
}
