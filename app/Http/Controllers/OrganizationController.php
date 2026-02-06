<?php

namespace App\Http\Controllers;

use App\Http\Requests\Organization\StoreOrganizationRequest;
use App\Http\Requests\Organization\UpdateOrganizationRequest;
use App\Models\Attachment;
use App\Models\Organization;
use App\Models\OrganizationRequest as OrganizationRequestModel;
use App\Models\Post;
use App\Models\PostMethod;
use App\Models\School;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Organization::query()
            ->with(['creator:id,name,avatar', 'school:id,name', 'campus:id,name'])
            ->where('status', 'active')
            ->withCount('activeMembers');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->filled('school_id')) {
            $query->where('school_id', $request->input('school_id'));
        }

        if ($request->filled('mode')) {
            if ($request->input('mode') === 'page') {
                $query->pageMode();
            } else {
                $query->organizationMode();
            }
        }

        $organizations = $query->orderBy('name')->paginate(12)->withQueryString();

        $user = $request->user();
        $organizations->getCollection()->transform(function ($org) use ($user) {
            $org->is_member = $user ? $org->isMember($user) : false;
            $org->is_following = $user ? $org->isFollowedBy($user) : false;
            $org->user_role = $user ? $org->getMemberRole($user) : null;
            $org->logo_url = $org->logo ? Storage::disk('public')->url($org->logo) : null;
            $org->cover_image_url = $org->cover_image ? Storage::disk('public')->url($org->cover_image) : null;

            return $org;
        });

        return Inertia::render('organizations/Index', [
            'organizations' => $organizations,
            'schools' => School::select('id', 'name')->orderBy('name')->get(),
            'filters' => $request->only(['search', 'school_id', 'mode']),
        ]);
    }

    public function my(Request $request): Response
    {
        $user = $request->user();

        $myOrganizations = $user->organizations()
            ->with(['creator:id,name', 'school:id,name', 'campus:id,name'])
            ->withCount('activeMembers')
            ->wherePivot('status', 'active')
            ->orderBy('name')
            ->get()
            ->map(function ($org) use ($user) {
                $org->is_member = true;
                $org->is_following = $org->isFollowedBy($user);
                $org->user_role = $org->getMemberRole($user);
                $org->logo_url = $org->logo ? Storage::disk('public')->url($org->logo) : null;
                $org->cover_image_url = $org->cover_image ? Storage::disk('public')->url($org->cover_image) : null;

                return $org;
            });

        return Inertia::render('organizations/My', [
            'organizations' => $myOrganizations,
        ]);
    }

    public function create(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        $schools = School::with('campuses:id,name,school_id')->select('id', 'name')->orderBy('name')->get();

        $approvedRequest = null;

        if ($request->filled('organization_request_id')) {
            $approvedRequest = OrganizationRequestModel::where('id', $request->query('organization_request_id'))
                ->where('user_id', $user->id)
                ->approved()
                ->where('organization_created', false)
                ->first();
        }

        if (! $approvedRequest) {
            $approvedRequest = $user->organizationRequests()
                ->approved()
                ->where('organization_created', false)
                ->first();
        }

        if (! $approvedRequest) {
            return redirect()->route('organization-requests.index')
                ->with('error', 'You need an approved organization request to create an organization. Please submit a request first.');
        }

        return Inertia::render('organizations/Create', [
            'schools' => $schools,
            'approvedRequest' => $approvedRequest,
        ]);
    }

    public function store(StoreOrganizationRequest $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        $approvedRequest = null;

        if ($request->filled('organization_request_id')) {
            $approvedRequest = OrganizationRequestModel::where('id', $request->input('organization_request_id'))
                ->where('user_id', $user->id)
                ->approved()
                ->where('organization_created', false)
                ->first();
        }

        if (! $approvedRequest) {
            $approvedRequest = $user->organizationRequests()
                ->approved()
                ->where('organization_created', false)
                ->first();
        }

        if (! $approvedRequest) {
            return back()->withErrors(['name' => 'You need an approved organization request to create an organization.']);
        }

        if ($validated['name'] !== $approvedRequest->organization_name) {
            return back()->withErrors([
                'name' => 'Organization name must match your approved request: '.$approvedRequest->organization_name,
            ]);
        }

        $validated['slug'] = $this->generateUniqueSlug($validated['name']);
        $validated['created_by'] = $user->id;
        $validated['status'] = 'active';

        if ($request->hasFile('logo')) {
            $validated['logo'] = $request->file('logo')->store('organizations/logos', 'public');
        }

        if ($request->hasFile('cover_image')) {
            $validated['cover_image'] = $request->file('cover_image')->store('organizations/covers', 'public');
        }

        $organization = Organization::create($validated);

        $organization->members()->attach($user->id, [
            'role' => 'president',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $approvedRequest->markOrganizationCreated($organization);

        // Refresh the model to ensure all attributes (especially slug) are properly loaded
        $organization->refresh();

        return redirect()->route('organizations.show', ['organization' => $organization])
            ->with('success', 'Organization created successfully!');
    }

    public function show(Organization $organization): Response
    {
        if ($organization->is_page_mode) {
            return $this->page($organization);
        }

        $organization->load([
            'creator:id,name,avatar',
            'school:id,name',
            'campus:id,name',
            'activeMembers' => function ($query) {
                $query->orderByRaw("FIELD(organization_members.role, 'president', 'vice_president', 'secretary', 'treasurer', 'officer', 'member')")
                    ->orderBy('organization_members.joined_at');
            },
        ]);

        $user = auth()->user();
        $userMembership = null;
        $canPost = false;

        if ($user) {
            $membership = $organization->members()->where('user_id', $user->id)->first();
            if ($membership) {
                $userMembership = [
                    'role' => $membership->pivot->role,
                    'custom_role_title' => $membership->pivot->custom_role_title,
                    'status' => $membership->pivot->status,
                    'joined_at' => $membership->pivot->joined_at,
                ];
                $canPost = $organization->userCanPost($user);
            }
        }

        $organization->logo_url = $organization->logo ? Storage::disk('public')->url($organization->logo) : null;
        $organization->cover_image_url = $organization->cover_image ? Storage::disk('public')->url($organization->cover_image) : null;

        // Transform members to flatten pivot data for the frontend
        $transformedMembers = $organization->activeMembers->map(function ($member) {
            return [
                'id' => $member->id,
                'name' => $member->name,
                'avatar' => $member->avatar ? Storage::disk('public')->url($member->avatar) : null,
                'role' => $member->pivot->role,
                'custom_role_title' => $member->pivot->custom_role_title,
                'joined_at' => $member->pivot->joined_at?->toISOString(),
            ];
        })->values()->all();

        return Inertia::render('organizations/Show', [
            'organization' => array_merge($organization->toArray(), [
                'activeMembers' => $transformedMembers,
            ]),
            'userMembership' => $userMembership,
            'feed' => Inertia::scroll(fn () => $this->buildPaginatedOrganizationFeed($organization, $user)),
            'canPost' => $canPost,
            'postComposer' => $canPost ? $this->organizationPostComposerOptions($organization, $user) : null,
            'canManage' => $user ? $this->canManageOrganization($organization, $user) : false,
            'canManageOfficers' => $user ? $this->canManageOfficers($organization, $user) : false,
        ]);
    }

    public function page(Organization $organization): Response
    {
        if (! $organization->is_page_mode) {
            return redirect()->route('organizations.show', $organization);
        }

        $organization->load([
            'creator:id,name,avatar',
            'school:id,name',
            'campus:id,name',
            'officers' => function ($query) {
                $query->limit(10);
            },
        ]);

        $user = auth()->user();
        $userFollowing = $user ? $organization->isFollowedBy($user) : false;
        $userMembership = null;
        $canPost = false;

        if ($user) {
            $membership = $organization->members()->where('user_id', $user->id)->first();
            if ($membership) {
                $userMembership = [
                    'role' => $membership->pivot->role,
                    'custom_role_title' => $membership->pivot->custom_role_title,
                    'status' => $membership->pivot->status,
                ];
                $canPost = $organization->userCanPost($user);
            }
        }

        $followersCount = $organization->followers()->count();

        $organization->logo_url = $organization->logo ? Storage::disk('public')->url($organization->logo) : null;
        $organization->cover_image_url = $organization->cover_image ? Storage::disk('public')->url($organization->cover_image) : null;

        return Inertia::render('organizations/Page', [
            'organization' => $organization,
            'userFollowing' => $userFollowing,
            'userMembership' => $userMembership,
            'followersCount' => $followersCount,
            'feed' => Inertia::scroll(fn () => $this->buildPaginatedOrganizationFeed($organization, $user)),
            'canPost' => $canPost,
            'postComposer' => $canPost ? $this->organizationPostComposerOptions($organization, $user) : null,
            'canManage' => $user ? $this->canManageOrganization($organization, $user) : false,
        ]);
    }

    public function edit(Organization $organization): Response|RedirectResponse
    {
        $user = auth()->user();

        if (! $this->canManageOrganization($organization, $user)) {
            abort(403, 'Unauthorized to edit this organization.');
        }

        $schools = School::with('campuses:id,name,school_id')->select('id', 'name')->orderBy('name')->get();

        $organization->logo_url = $organization->logo ? Storage::disk('public')->url($organization->logo) : null;
        $organization->cover_image_url = $organization->cover_image ? Storage::disk('public')->url($organization->cover_image) : null;

        return Inertia::render('organizations/Edit', [
            'organization' => $organization,
            'schools' => $schools,
        ]);
    }

    public function update(UpdateOrganizationRequest $request, Organization $organization): RedirectResponse
    {
        $user = $request->user();

        if (! $this->canManageOrganization($organization, $user)) {
            abort(403, 'Unauthorized to update this organization.');
        }

        $validated = $request->validated();
        $validated['slug'] = Str::slug($validated['name']);

        if ($request->hasFile('logo')) {
            if ($organization->logo) {
                Storage::disk('public')->delete($organization->logo);
            }
            $validated['logo'] = $request->file('logo')->store('organizations/logos', 'public');
        }

        if ($request->hasFile('cover_image')) {
            if ($organization->cover_image) {
                Storage::disk('public')->delete($organization->cover_image);
            }
            $validated['cover_image'] = $request->file('cover_image')->store('organizations/covers', 'public');
        }

        $organization->update($validated);

        return redirect()->route('organizations.show', $organization)
            ->with('success', 'Organization updated successfully!');
    }

    public function destroy(Organization $organization): RedirectResponse
    {
        $user = auth()->user();

        if ($organization->created_by !== $user->id) {
            abort(403, 'Unauthorized to delete this organization.');
        }

        if ($organization->logo) {
            Storage::disk('public')->delete($organization->logo);
        }
        if ($organization->cover_image) {
            Storage::disk('public')->delete($organization->cover_image);
        }

        $organization->delete();

        return redirect()->route('organizations.index')
            ->with('success', 'Organization deleted successfully!');
    }

    public function join(Organization $organization): RedirectResponse
    {
        $user = auth()->user();

        if ($organization->members()->where('user_id', $user->id)->exists()) {
            return back()->with('error', 'You are already a member of this organization.');
        }

        $organization->members()->attach($user->id, [
            'role' => 'member',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        return back()->with('success', 'You have successfully joined the organization!');
    }

    public function leave(Organization $organization): RedirectResponse
    {
        $user = auth()->user();

        $membership = $organization->members()->where('user_id', $user->id)->first();

        if (! $membership) {
            return back()->with('error', 'You are not a member of this organization.');
        }

        if ($membership->pivot->role === 'president') {
            return back()->with('error', 'Presidents must transfer leadership before leaving.');
        }

        $organization->members()->detach($user->id);

        return back()->with('success', 'You have left the organization.');
    }

    public function follow(Organization $organization): RedirectResponse
    {
        $user = auth()->user();

        if ($organization->isFollowedBy($user)) {
            return back()->with('error', 'You are already following this organization.');
        }

        $organization->followers()->attach($user->id);

        return back()->with('success', 'You are now following this organization!');
    }

    public function unfollow(Organization $organization): RedirectResponse
    {
        $user = auth()->user();

        if (! $organization->isFollowedBy($user)) {
            return back()->with('error', 'You are not following this organization.');
        }

        $organization->followers()->detach($user->id);

        return back()->with('success', 'You have unfollowed this organization.');
    }

    public function togglePageMode(Organization $organization): RedirectResponse
    {
        $user = auth()->user();

        if (! $this->canManageOrganization($organization, $user)) {
            abort(403, 'You do not have permission to modify this organization.');
        }

        $organization->update([
            'is_page_mode' => ! $organization->is_page_mode,
        ]);

        $mode = $organization->is_page_mode ? 'page' : 'organization';

        return back()->with('success', "Organization switched to {$mode} mode successfully!");
    }

    public function followers(Organization $organization): Response|RedirectResponse
    {
        if (! $organization->is_page_mode) {
            return redirect()->route('organizations.show', $organization);
        }

        $followers = $organization->followers()
            ->select('users.id', 'users.name', 'users.avatar')
            ->orderBy('organization_followers.created_at', 'desc')
            ->paginate(20);

        $organization->logo_url = $organization->logo ? Storage::disk('public')->url($organization->logo) : null;

        return Inertia::render('organizations/Followers', [
            'organization' => $organization,
            'followers' => $followers,
        ]);
    }

    public function officers(Organization $organization): Response|RedirectResponse
    {
        $user = auth()->user();

        if (! $this->canManageOfficers($organization, $user)) {
            abort(403, 'Only the president can manage officers.');
        }

        $organization->load([
            'activeMembers' => function ($query) {
                $query->orderByRaw("FIELD(organization_members.role, 'president', 'vice_president', 'secretary', 'treasurer', 'officer', 'member')")
                    ->orderBy('organization_members.joined_at');
            },
        ]);

        $availableRoles = [
            'vice_president' => 'Vice President',
            'secretary' => 'Secretary',
            'treasurer' => 'Treasurer',
            'officer' => 'Officer',
        ];

        $members = $organization->activeMembers
            ->where('pivot.role', 'member')
            ->map(function ($member) {
                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'avatar' => $member->avatar ? Storage::disk('public')->url($member->avatar) : null,
                ];
            })->values();

        $currentOfficers = $organization->activeMembers
            ->where('pivot.role', '!=', 'member')
            ->map(function ($member) {
                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'avatar' => $member->avatar ? Storage::disk('public')->url($member->avatar) : null,
                    'role' => $member->pivot->role,
                    'custom_role_title' => $member->pivot->custom_role_title,
                ];
            })->values();

        $organization->logo_url = $organization->logo ? Storage::disk('public')->url($organization->logo) : null;

        return Inertia::render('organizations/Officers', [
            'organization' => $organization,
            'availableRoles' => $availableRoles,
            'members' => $members,
            'currentOfficers' => $currentOfficers,
        ]);
    }

    public function addOfficer(Request $request, Organization $organization): RedirectResponse
    {
        $user = auth()->user();

        if (! $this->canManageOfficers($organization, $user)) {
            abort(403, 'Only the president can manage officers.');
        }

        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'role' => ['nullable', 'in:vice_president,secretary,treasurer,officer'],
            'custom_role_title' => ['nullable', 'string', 'max:100'],
        ]);

        if (empty($validated['role']) && empty($validated['custom_role_title'])) {
            return back()->withErrors([
                'role' => 'Please select a role or provide a custom role title.',
            ]);
        }

        if (! empty($validated['custom_role_title']) && empty($validated['role'])) {
            $validated['role'] = 'officer';
        }

        if (empty($validated['role'])) {
            $validated['role'] = 'officer';
        }

        $membership = $organization->members()->where('user_id', $validated['user_id'])->first();

        if (! $membership) {
            return back()->with('error', 'User must be a member of the organization first.');
        }

        $organization->members()->updateExistingPivot($validated['user_id'], [
            'role' => $validated['role'],
            'custom_role_title' => $validated['custom_role_title'] ?: null,
        ]);

        $appointedUser = User::find($validated['user_id']);

        $roleName = $validated['custom_role_title'] ?: match ($validated['role']) {
            'vice_president' => 'Vice President',
            'secretary' => 'Secretary',
            'treasurer' => 'Treasurer',
            'officer' => 'Officer',
            default => 'Officer',
        };

        return back()->with('success', "{$appointedUser->name} has been appointed as {$roleName}.");
    }

    public function removeOfficer(Request $request, Organization $organization): RedirectResponse
    {
        $user = auth()->user();

        if (! $this->canManageOfficers($organization, $user)) {
            abort(403, 'Only the president can manage officers.');
        }

        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
        ]);

        $membership = $organization->members()->where('user_id', $validated['user_id'])->first();

        if ($membership && $membership->pivot->role === 'president') {
            return back()->with('error', 'Cannot remove the president from their role.');
        }

        $organization->members()->updateExistingPivot($validated['user_id'], [
            'role' => 'member',
            'custom_role_title' => null,
        ]);

        $demotedUser = User::find($validated['user_id']);

        return back()->with('success', "{$demotedUser->name} has been demoted to regular member.");
    }

    public function dashboard(Organization $organization): Response
    {
        $user = auth()->user();

        if (! $organization->isOfficer($user)) {
            abort(403, 'Only officers can access the organization dashboard.');
        }

        $stats = [
            'total_members' => $organization->activeMembers()->count(),
            'total_posts' => $organization->posts()->count(),
            'total_reactions' => $organization->posts()->withCount('reactions')->get()->sum('reactions_count'),
            'total_comments' => $organization->posts()->withCount('comments')->get()->sum('comments_count'),
            'pending_members' => $organization->members()->where('organization_members.status', 'pending')->count(),
        ];

        $recentMembers = $organization->members()
            ->where('organization_members.joined_at', '>=', now()->subDays(30))
            ->orderBy('organization_members.joined_at', 'desc')
            ->take(10)
            ->get()
            ->map(function ($member) {
                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'avatar' => $member->avatar ? Storage::disk('public')->url($member->avatar) : null,
                    'joined_at' => $member->pivot->joined_at,
                    'role' => $member->pivot->role,
                ];
            });

        $recentPosts = $organization->posts()
            ->with(['user:id,name'])
            ->withCount(['reactions', 'comments'])
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get();

        $monthlyGrowth = [];
        for ($i = 5; $i >= 0; $i--) {
            $date = now()->subMonths($i);
            $monthStart = $date->copy()->startOfMonth();
            $monthEnd = $date->copy()->endOfMonth();

            $monthlyGrowth[] = [
                'month' => $date->format('M Y'),
                'new_members' => $organization->members()
                    ->whereBetween('organization_members.joined_at', [$monthStart, $monthEnd])
                    ->count(),
                'new_posts' => $organization->posts()
                    ->whereBetween('created_at', [$monthStart, $monthEnd])
                    ->count(),
            ];
        }

        $organization->logo_url = $organization->logo ? Storage::disk('public')->url($organization->logo) : null;

        return Inertia::render('organizations/Dashboard', [
            'organization' => $organization,
            'stats' => $stats,
            'recentMembers' => $recentMembers,
            'recentPosts' => $recentPosts,
            'monthlyGrowth' => $monthlyGrowth,
        ]);
    }

    public function search(Request $request)
    {
        $query = $request->get('q', '');

        if (empty($query) || strlen($query) < 1) {
            return response()->json([
                'success' => true,
                'organizations' => [],
            ]);
        }

        $user = $request->user();

        $organizations = Organization::with(['creator:id,name'])
            ->where('status', 'active')
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('description', 'like', "%{$query}%");
            })
            ->withCount('activeMembers')
            ->orderBy('name')
            ->limit(10)
            ->get()
            ->map(function ($org) use ($user) {
                return [
                    'id' => $org->id,
                    'name' => $org->name,
                    'slug' => $org->slug,
                    'description' => $org->description ? Str::limit($org->description, 100) : null,
                    'logo_url' => $org->logo ? Storage::disk('public')->url($org->logo) : null,
                    'active_members_count' => $org->active_members_count,
                    'is_page_mode' => $org->is_page_mode,
                    'is_member' => $user ? $org->isMember($user) : false,
                    'is_following' => $user ? $org->isFollowedBy($user) : false,
                ];
            });

        return response()->json([
            'success' => true,
            'organizations' => $organizations,
        ]);
    }

    protected function canManageOrganization(Organization $organization, ?User $user): bool
    {
        if (! $user) {
            return false;
        }

        if ($organization->created_by === $user->id) {
            return true;
        }

        return $organization->isOfficer($user);
    }

    protected function canManageOfficers(Organization $organization, ?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $organization->isPresident($user);
    }

    /**
     * Build normalized feed for organization posts.
     *
     * @return array<int, array<string, mixed>>
     */
    protected function buildOrganizationFeed(Organization $organization, ?User $user): array
    {
        $posts = $organization->posts()
            ->with([
                'user:id,name,username,avatar',
                'organization:id,name,slug,logo',
                'group:id,name,slug,logo',
                'postMethod:id,name,slug',
                'tags:id,name,slug,color',
                'fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $user?->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
            ])
            ->withCount([
                'comments as comments_count' => fn ($query) => $query->whereNull('parent_id'),
                'shares',
                'reactions',
                'reactions as likes_count' => fn ($query) => $query->where('type', 'like'),
                'reactions as loves_count' => fn ($query) => $query->where('type', 'love'),
                'reactions as hahas_count' => fn ($query) => $query->where('type', 'haha'),
                'reactions as wows_count' => fn ($query) => $query->where('type', 'wow'),
                'reactions as sads_count' => fn ($query) => $query->where('type', 'sad'),
                'reactions as angrys_count' => fn ($query) => $query->where('type', 'angry'),
            ])
            ->published()
            ->latest('published_at')
            ->take(50)
            ->get();

        return $posts->map(fn (Post $post) => $this->presentPost($post, $user))->values()->all();
    }

    /**
     * Build paginated feed for organization posts (used with Inertia::scroll).
     */
    protected function buildPaginatedOrganizationFeed(Organization $organization, ?User $user): \Illuminate\Pagination\LengthAwarePaginator
    {
        $posts = $organization->posts()
            ->with([
                'user:id,name,username,avatar',
                'organization:id,name,slug,logo',
                'group:id,name,slug,logo',
                'postMethod:id,name,slug',
                'tags:id,name,slug,color',
                'fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $user?->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
            ])
            ->withCount([
                'comments as comments_count' => fn ($query) => $query->whereNull('parent_id'),
                'shares',
                'reactions',
                'reactions as likes_count' => fn ($query) => $query->where('type', 'like'),
                'reactions as loves_count' => fn ($query) => $query->where('type', 'love'),
                'reactions as hahas_count' => fn ($query) => $query->where('type', 'haha'),
                'reactions as wows_count' => fn ($query) => $query->where('type', 'wow'),
                'reactions as sads_count' => fn ($query) => $query->where('type', 'sad'),
                'reactions as angrys_count' => fn ($query) => $query->where('type', 'angry'),
            ])
            ->published()
            ->latest('published_at')
            ->paginate(10);

        $posts->through(fn (Post $post) => $this->presentPost($post, $user));

        return $posts;
    }

    /**
     * Present a post in the normalized feed format.
     *
     * @return array<string, mixed>
     */
    protected function presentPost(Post $post, ?User $user): array
    {
        return [
            'id' => $post->id,
            'type' => 'post',
            'created_at' => optional($post->published_at ?? $post->created_at)->toISOString(),
            'data' => [
                'id' => $post->id,
                'uuid' => $post->uuid,
                'title' => $post->title,
                'content' => $post->content,
                'body' => $post->content,
                'type' => $post->type,
                'status' => $post->status,
                'facebook_embed_url' => $post->facebook_embed_url,
                'user' => $post->user ? [
                    'id' => $post->user->id,
                    'name' => $post->user->name,
                    'avatar' => $post->user->avatar ? Storage::disk('public')->url($post->user->avatar) : null,
                ] : null,
                'organization' => $post->organization ? [
                    'id' => $post->organization->id,
                    'name' => $post->organization->name,
                    'slug' => $post->organization->slug,
                    'logo' => $post->organization->logo ? Storage::disk('public')->url($post->organization->logo) : null,
                ] : null,
                'group' => $post->group ? [
                    'id' => $post->group->id,
                    'name' => $post->group->name,
                    'slug' => $post->group->slug,
                    'logo' => $post->group->logo ? Storage::disk('public')->url($post->group->logo) : null,
                ] : null,
                'organization_id' => $post->organization_id,
                'group_id' => $post->group_id,
                'post_method' => $post->postMethod ? [
                    'id' => $post->postMethod->id,
                    'name' => $post->postMethod->name,
                    'slug' => $post->postMethod->slug,
                ] : null,
                'is_pinned' => $post->is_pinned,
                'visibility' => $post->visibility,
                'published_at' => optional($post->published_at)->toISOString(),
                'images' => $this->formatImages($post->images ?? []),
                'raw_images' => $post->images ?? [],
                'files' => $post->fileAttachments->map(fn ($attachment) => $this->formatAttachment($attachment))->all(),
                'tags' => $post->tags->map(fn ($tag) => [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                    'color' => $tag->color,
                ])->all(),
                'reactions_count' => $post->reactions_count ?? 0,
                'comments_count' => $post->comments_count ?? 0,
                'shares_count' => $post->shares_count ?? 0,
                'current_user_reaction' => $post->reactions->first()?->type,
                'reaction_counts' => [
                    'like' => $post->likes_count ?? 0,
                    'love' => $post->loves_count ?? 0,
                    'haha' => $post->hahas_count ?? 0,
                    'wow' => $post->wows_count ?? 0,
                    'sad' => $post->sads_count ?? 0,
                    'angry' => $post->angrys_count ?? 0,
                ],
                'can_edit' => $user ? $user->id === $post->user_id : false,
                'can_delete' => $user ? $user->id === $post->user_id : false,
                'is_saved' => $user ? $post->isSavedBy($user) : false,
                'is_reported' => $user ? $post->isReportedBy($user) : false,
            ],
        ];
    }

    /**
     * Format attachment for the feed.
     *
     * @return array<string, mixed>
     */
    protected function formatAttachment(Attachment $attachment): array
    {
        return [
            'id' => $attachment->id,
            'name' => $attachment->original_filename,
            'url' => $attachment->url,
            'size' => $attachment->formatted_size,
            'file_size' => $attachment->file_size,
            'type' => $attachment->file_type,
        ];
    }

    /**
     * Format images for the feed.
     *
     * @param  array<int, string>  $images
     * @return array<int, string>
     */
    protected function formatImages(array $images): array
    {
        return collect($images)
            ->filter()
            ->map(fn ($path) => Storage::disk('public')->url($path))
            ->values()
            ->all();
    }

    /**
     * Get post composer options for an organization.
     *
     * @return array<string, mixed>
     */
    protected function organizationPostComposerOptions(Organization $organization, User $user): array
    {
        $visibilityOptions = [
            [
                'value' => 'organization_only',
                'label' => 'Organization Members',
                'description' => 'Only members of this organization can see this post.',
            ],
            [
                'value' => 'officers_only',
                'label' => 'Officers Only',
                'description' => 'Only officers of this organization can see this post.',
            ],
            [
                'value' => 'same_school_only',
                'label' => 'Same School',
                'description' => 'Only users from the same school can see this post.',
            ],
            [
                'value' => 'same_campus_only',
                'label' => 'Same Campus',
                'description' => 'Only users from the same campus can see this post.',
            ],
            [
                'value' => 'public',
                'label' => 'Public',
                'description' => 'Anyone can see this post.',
            ],
        ];

        $orgMethod = PostMethod::query()->bySlug('organization')->first();

        // First try to get organization-specific tags, fallback to all active tags
        $tags = collect();
        if ($orgMethod) {
            $tags = Tag::query()
                ->active()
                ->where('post_method_id', $orgMethod->id)
                ->select('id', 'name', 'slug', 'color')
                ->orderBy('name')
                ->get();
        }

        // If no organization-specific tags exist, show all active tags
        if ($tags->isEmpty()) {
            $tags = Tag::query()
                ->active()
                ->select('id', 'name', 'slug', 'color')
                ->orderBy('name')
                ->get();
        }

        return [
            'organization_id' => $organization->id,
            'organization_name' => $organization->name,
            'default_visibility' => Post::getDefaultVisibility('organization'),
            'visibility_options' => $visibilityOptions,
            'tags' => $tags->map(fn ($tag) => $tag->only(['id', 'name', 'slug', 'color']))->all(),
            'limits' => [
                'images' => 5,
                'attachments' => 10,
            ],
        ];
    }

    /**
     * Generate a unique slug for an organization.
     */
    private function generateUniqueSlug(string $name, ?int $organizationId = null): string
    {
        // Try multiple approaches to generate a valid slug from the name

        // 1. Try direct slug generation
        $slug = Str::slug($name);

        // 2. If empty, try transliterating with iconv
        if (empty($slug) && function_exists('iconv')) {
            $transliterated = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name);
            if ($transliterated) {
                $slug = Str::slug($transliterated);
            }
        }

        // 3. If still empty, extract any ASCII characters
        if (empty($slug)) {
            $asciiOnly = preg_replace('/[^a-zA-Z0-9\s-]/', ' ', $name);
            $slug = Str::slug($asciiOnly);
        }

        // 4. Final fallback: use first few words of the name + timestamp
        if (empty($slug)) {
            $slug = 'organization-'.time();
        }

        $originalSlug = $slug;
        $counter = 1;

        while (true) {
            $query = Organization::where('slug', $slug);

            if ($organizationId) {
                $query->where('id', '!=', $organizationId);
            }

            if (! $query->exists()) {
                break;
            }

            $slug = $originalSlug.'-'.$counter;
            $counter++;
        }

        return $slug;
    }
}
