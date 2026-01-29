<?php

namespace App\Http\Controllers;

use App\Events\GroupMembershipCreated;
use App\Models\Attachment;
use App\Models\Group;
use App\Models\Organization;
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

class GroupController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Group::query()
            ->with(['creator:id,name,avatar', 'organization:id,name,slug', 'school:id,name', 'campus:id,name'])
            ->active()
            ->withCount('activeMembers');

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->filled('visibility') && in_array($request->input('visibility'), ['public', 'private'])) {
            $query->where('visibility', $request->input('visibility'));
        }

        if ($request->filled('organization_id')) {
            $query->where('organization_id', $request->input('organization_id'));
        }

        if ($request->filled('school_id')) {
            $query->where('school_id', $request->input('school_id'));
        }

        $groups = $query->orderBy('name')->paginate(12)->withQueryString();

        $user = $request->user();
        $groups->getCollection()->transform(function ($group) use ($user) {
            $group->is_member = $user ? $group->isMember($user) : false;
            $group->user_role = $user ? $group->getMemberRole($user) : null;
            $group->logo_url = $group->logo ? Storage::disk('public')->url($group->logo) : null;
            $group->cover_image_url = $group->cover_image ? Storage::disk('public')->url($group->cover_image) : null;
            $group->pending_membership = $user ? $group->members()->where('user_id', $user->id)->where('status', 'pending')->exists() : false;

            return $group;
        });

        return Inertia::render('groups/Index', [
            'groups' => $groups,
            'schools' => School::select('id', 'name')->orderBy('name')->get(),
            'organizations' => Organization::active()->select('id', 'name')->orderBy('name')->get(),
            'filters' => $request->only(['search', 'visibility', 'organization_id', 'school_id']),
        ]);
    }

    public function my(Request $request): Response
    {
        $user = $request->user();

        $myGroups = $user->activeGroups()
            ->with(['creator:id,name', 'organization:id,name,slug', 'school:id,name', 'campus:id,name'])
            ->withCount('activeMembers')
            ->orderBy('name')
            ->get()
            ->map(function ($group) use ($user) {
                $group->is_member = true;
                $group->user_role = $group->getMemberRole($user);
                $group->logo_url = $group->logo ? Storage::disk('public')->url($group->logo) : null;
                $group->cover_image_url = $group->cover_image ? Storage::disk('public')->url($group->cover_image) : null;

                return $group;
            });

        $pendingGroups = $user->groups()
            ->with(['creator:id,name', 'organization:id,name,slug'])
            ->withCount('activeMembers')
            ->wherePivot('status', 'pending')
            ->orderBy('name')
            ->get()
            ->map(function ($group) {
                $group->is_member = false;
                $group->pending_membership = true;
                $group->logo_url = $group->logo ? Storage::disk('public')->url($group->logo) : null;
                $group->cover_image_url = $group->cover_image ? Storage::disk('public')->url($group->cover_image) : null;

                return $group;
            });

        return Inertia::render('groups/My', [
            'myGroups' => $myGroups,
            'pendingGroups' => $pendingGroups,
        ]);
    }

    public function create(Request $request): Response
    {
        $schools = School::with('campuses:id,name,school_id')->select('id', 'name')->orderBy('name')->get();
        $organizations = Organization::active()->select('id', 'name')->orderBy('name')->get();

        return Inertia::render('groups/Create', [
            'schools' => $schools,
            'organizations' => $organizations,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'organization_id' => ['nullable', 'exists:organizations,id'],
            'school_id' => ['required', 'exists:schools,id'],
            'campus_id' => ['required', 'exists:campuses,id'],
            'visibility' => ['required', 'in:public,private'],
            'post_approval' => ['required', 'in:none,required'],
            'allow_file_sharing' => ['boolean'],
            'max_file_size_mb' => ['integer', 'min:1', 'max:100'],
            'logo' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:2048'],
            'cover_image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:5120'],
        ]);

        $validated['slug'] = Group::generateSlug($validated['name']);
        $validated['created_by'] = $request->user()->id;
        $validated['status'] = 'active';

        if ($request->hasFile('logo')) {
            $validated['logo'] = $request->file('logo')->store('groups/logos', 'public');
        }

        if ($request->hasFile('cover_image')) {
            $validated['cover_image'] = $request->file('cover_image')->store('groups/covers', 'public');
        }

        $group = Group::create($validated);

        // Add creator as admin
        $group->members()->attach($request->user()->id, [
            'role' => 'admin',
            'status' => 'active',
            'joined_at' => now(),
        ]);

        return redirect()->route('groups.show', $group)
            ->with('success', 'Group created successfully!');
    }

    public function show(Group $group): Response|RedirectResponse
    {
        $user = auth()->user();

        // For private groups, check if user has access
        $isPrivateGroupNonMember = false;
        if ($group->visibility === 'private') {
            if (! $user) {
                return redirect()->route('login')->with('error', 'Please login to view this private group.');
            }

            if (! $group->hasActiveMember($user) && ! $group->hasMember($user)) {
                $isPrivateGroupNonMember = true;
            }
        }

        $group->load([
            'creator:id,name,avatar',
            'organization:id,name,slug,logo',
            'school:id,name',
            'campus:id,name',
        ]);

        // Load active members
        $activeMembers = $group->activeMembers()
            ->orderByRaw("FIELD(group_members.role, 'admin', 'moderator', 'member')")
            ->orderBy('group_members.joined_at')
            ->get();

        $transformedMembers = $activeMembers->map(function ($member) {
            return [
                'id' => $member->id,
                'name' => $member->name,
                'avatar' => $member->avatar ? Storage::disk('public')->url($member->avatar) : null,
                'role' => $member->pivot->role,
                'joined_at' => $member->pivot->joined_at?->toISOString(),
            ];
        })->values()->all();

        $userMembership = null;
        $canPost = false;

        if ($user) {
            $membership = $group->members()->where('user_id', $user->id)->first();
            if ($membership) {
                $userMembership = [
                    'role' => $membership->pivot->role,
                    'status' => $membership->pivot->status,
                    'joined_at' => $membership->pivot->joined_at,
                ];
                $canPost = $membership->pivot->status === 'active';
            }
        }

        // For non-members of private groups, only show basic info
        if ($isPrivateGroupNonMember) {
            $group->logo_url = $group->logo ? Storage::disk('public')->url($group->logo) : null;
            $group->cover_image_url = $group->cover_image ? Storage::disk('public')->url($group->cover_image) : null;

            return Inertia::render('groups/Show', [
                'group' => array_merge($group->toArray(), [
                    'activeMembers' => [],
                    'active_members_count' => $activeMembers->count(),
                ]),
                'userMembership' => $userMembership,
                'feed' => ['data' => []],
                'canPost' => false,
                'postComposer' => null,
                'canManage' => false,
                'isPrivateGroupNonMember' => true,
            ]);
        }

        $group->logo_url = $group->logo ? Storage::disk('public')->url($group->logo) : null;
        $group->cover_image_url = $group->cover_image ? Storage::disk('public')->url($group->cover_image) : null;

        return Inertia::render('groups/Show', [
            'group' => array_merge($group->toArray(), [
                'activeMembers' => $transformedMembers,
                'active_members_count' => $activeMembers->count(),
            ]),
            'userMembership' => $userMembership,
            'feed' => Inertia::scroll(fn () => $this->buildPaginatedGroupFeed($group, $user)),
            'canPost' => $canPost,
            'postComposer' => $canPost ? $this->groupPostComposerOptions($group, $user) : null,
            'canManage' => $user ? $group->userCanModerate($user) : false,
            'isPrivateGroupNonMember' => false,
        ]);
    }

    public function edit(Group $group): Response|RedirectResponse
    {
        $user = auth()->user();

        if (! $group->userCanModerate($user)) {
            abort(403, 'Unauthorized to edit this group.');
        }

        $schools = School::with('campuses:id,name,school_id')->select('id', 'name')->orderBy('name')->get();
        $organizations = Organization::active()->select('id', 'name')->orderBy('name')->get();

        $group->logo_url = $group->logo ? Storage::disk('public')->url($group->logo) : null;
        $group->cover_image_url = $group->cover_image ? Storage::disk('public')->url($group->cover_image) : null;

        return Inertia::render('groups/Edit', [
            'group' => $group,
            'schools' => $schools,
            'organizations' => $organizations,
            'canDelete' => $group->created_by === $user->id,
        ]);
    }

    public function update(Request $request, Group $group): RedirectResponse
    {
        $user = $request->user();

        if (! $group->userCanModerate($user)) {
            abort(403, 'Unauthorized to update this group.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'organization_id' => ['nullable', 'exists:organizations,id'],
            'school_id' => ['required', 'exists:schools,id'],
            'campus_id' => ['required', 'exists:campuses,id'],
            'visibility' => ['required', 'in:public,private'],
            'post_approval' => ['required', 'in:none,required'],
            'allow_file_sharing' => ['nullable'],
            'max_file_size_mb' => ['nullable', 'integer', 'min:1', 'max:100'],
            'allowed_file_types' => ['nullable', 'array'],
            'allowed_file_types.*' => ['string'],
            'logo' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:2048'],
            'cover_image' => ['nullable', 'image', 'mimes:jpeg,png,jpg,gif', 'max:5120'],
        ]);

        // Handle boolean conversion from form data
        $validated['allow_file_sharing'] = filter_var($request->input('allow_file_sharing'), FILTER_VALIDATE_BOOLEAN);

        // Set defaults for optional fields
        $validated['max_file_size_mb'] = $validated['max_file_size_mb'] ?? 10;
        $validated['allowed_file_types'] = $validated['allowed_file_types'] ?? [];

        // Update slug if name changed
        if ($validated['name'] !== $group->name) {
            $validated['slug'] = Group::generateSlug($validated['name']);
        }

        if ($request->hasFile('logo')) {
            if ($group->logo) {
                Storage::disk('public')->delete($group->logo);
            }
            $validated['logo'] = $request->file('logo')->store('groups/logos', 'public');
        } else {
            // Don't overwrite existing logo if no new one provided
            unset($validated['logo']);
        }

        if ($request->hasFile('cover_image')) {
            if ($group->cover_image) {
                Storage::disk('public')->delete($group->cover_image);
            }
            $validated['cover_image'] = $request->file('cover_image')->store('groups/covers', 'public');
        } else {
            // Don't overwrite existing cover_image if no new one provided
            unset($validated['cover_image']);
        }

        $group->update($validated);

        return redirect()->route('groups.show', $group)
            ->with('success', 'Group updated successfully!');
    }

    public function destroy(Group $group): RedirectResponse
    {
        $user = auth()->user();

        if ($group->created_by !== $user->id) {
            abort(403, 'Unauthorized to delete this group.');
        }

        if ($group->logo) {
            Storage::disk('public')->delete($group->logo);
        }
        if ($group->cover_image) {
            Storage::disk('public')->delete($group->cover_image);
        }

        $group->delete();

        return redirect()->route('groups.index')
            ->with('success', 'Group deleted successfully!');
    }

    public function join(Group $group): RedirectResponse
    {
        $user = auth()->user();

        if ($group->hasMember($user)) {
            return back()->with('error', 'You are already a member of this group.');
        }

        // For private groups, join as pending; for public groups, join as active
        $status = $group->visibility === 'private' ? 'pending' : 'active';

        $group->members()->attach($user->id, [
            'role' => 'member',
            'status' => $status,
            'joined_at' => $status === 'active' ? now() : null,
        ]);

        $message = $status === 'pending'
            ? 'Join request sent! Waiting for approval.'
            : 'Successfully joined the group!';

        return back()->with('success', $message);
    }

    public function leave(Group $group): RedirectResponse
    {
        $user = auth()->user();

        if (! $group->hasMember($user)) {
            return back()->with('error', 'You are not a member of this group.');
        }

        if ($group->created_by === $user->id) {
            return back()->with('error', 'Group creators cannot leave their own group.');
        }

        $group->members()->detach($user->id);

        return back()->with('success', 'You have left the group.');
    }

    public function members(Group $group): Response
    {
        $user = auth()->user();

        if (! $group->userCanModerate($user)) {
            abort(403, 'You do not have permission to manage members.');
        }

        $activeMembers = $group->activeMembers()
            ->orderByRaw("FIELD(group_members.role, 'admin', 'moderator', 'member')")
            ->orderBy('group_members.joined_at')
            ->get()
            ->map(function ($member) {
                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'email' => $member->email,
                    'avatar' => $member->avatar ? Storage::disk('public')->url($member->avatar) : null,
                    'role' => $member->pivot->role,
                    'pivot' => [
                        'role' => $member->pivot->role,
                        'status' => $member->pivot->status,
                        'joined_at' => $member->pivot->joined_at?->toISOString(),
                        'created_at' => $member->pivot->created_at?->toISOString(),
                    ],
                ];
            });

        $pendingMembers = $group->pendingMembers()
            ->orderBy('group_members.created_at', 'desc')
            ->get()
            ->map(function ($member) {
                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'email' => $member->email,
                    'avatar' => $member->avatar ? Storage::disk('public')->url($member->avatar) : null,
                    'pivot' => [
                        'created_at' => $member->pivot->created_at?->toISOString(),
                    ],
                ];
            });

        $moderators = $group->moderators()
            ->get()
            ->map(function ($member) {
                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'email' => $member->email,
                    'avatar' => $member->avatar ? Storage::disk('public')->url($member->avatar) : null,
                    'role' => $member->pivot->role,
                ];
            });

        $group->logo_url = $group->logo ? Storage::disk('public')->url($group->logo) : null;

        return Inertia::render('groups/Members', [
            'group' => array_merge($group->toArray(), [
                'activeMembers' => $activeMembers,
                'pendingMembers' => $pendingMembers,
                'moderators' => $moderators,
            ]),
            'stats' => [
                'total' => $group->members()->count(),
                'active' => $activeMembers->count(),
                'pending' => $pendingMembers->count(),
                'moderators' => $moderators->count(),
            ],
        ]);
    }

    public function approveMember(Group $group, User $user): RedirectResponse
    {
        $currentUser = auth()->user();

        if (! $group->userCanModerate($currentUser)) {
            abort(403, 'You do not have permission to approve members.');
        }

        $group->members()->updateExistingPivot($user->id, [
            'status' => 'active',
            'joined_at' => now(),
        ]);

        // Notify the user that they were approved
        event(new GroupMembershipCreated($user, $group));

        return back()->with('success', 'Member approved successfully!');
    }

    public function rejectMember(Group $group, User $user): RedirectResponse
    {
        $currentUser = auth()->user();

        if (! $group->userCanModerate($currentUser)) {
            abort(403, 'You do not have permission to reject members.');
        }

        $group->members()->detach($user->id);

        return back()->with('success', 'Member request rejected.');
    }

    public function removeMember(Group $group, User $user): RedirectResponse
    {
        $currentUser = auth()->user();

        if (! $group->userCanModerate($currentUser)) {
            abort(403, 'You do not have permission to remove members.');
        }

        if ($group->created_by === $user->id) {
            return back()->with('error', 'Cannot remove the group creator.');
        }

        $group->members()->detach($user->id);

        return back()->with('success', 'Member removed successfully.');
    }

    public function updateMemberRole(Request $request, Group $group, User $user): RedirectResponse
    {
        $currentUser = auth()->user();

        if (! $group->userCanModerate($currentUser)) {
            abort(403, 'You do not have permission to update member roles.');
        }

        $validated = $request->validate([
            'role' => ['required', 'in:member,moderator,admin'],
        ]);

        if ($group->created_by === $user->id) {
            return back()->with('error', "Cannot change the group creator's role.");
        }

        $group->members()->updateExistingPivot($user->id, [
            'role' => $validated['role'],
        ]);

        return back()->with('success', 'Member role updated successfully.');
    }

    public function pendingPosts(Group $group): Response
    {
        $user = auth()->user();

        if (! $group->userCanModerate($user)) {
            abort(403, 'You do not have permission to moderate posts.');
        }

        $pendingPosts = $group->pendingPosts()
            ->with([
                'user:id,name,email,avatar',
                'postMethod:id,name,slug',
                'tags:id,name,slug,color',
                'fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
            ])
            ->latest('created_at')
            ->paginate(10);

        // Transform the posts to include formatted images and user avatars
        $pendingPosts->getCollection()->transform(function ($post) {
            $post->user->avatar = $post->user->avatar ? Storage::disk('public')->url($post->user->avatar) : null;
            $post->images = $this->formatImages($post->images ?? []);
            $post->file_attachments = $post->fileAttachments->map(fn ($attachment) => [
                'id' => $attachment->id,
                'original_filename' => $attachment->original_filename,
                'formatted_size' => $attachment->formatted_size,
                'url' => $attachment->url,
            ]);

            return $post;
        });

        $group->logo_url = $group->logo ? Storage::disk('public')->url($group->logo) : null;

        return Inertia::render('groups/PendingPosts', [
            'group' => $group,
            'pendingPosts' => $pendingPosts,
            'stats' => [
                'pending' => $group->pendingPosts()->count(),
                'approved' => $group->approvedPosts()->count(),
                'rejected' => $group->posts()->where('approval_status', 'rejected')->count(),
            ],
        ]);
    }

    public function approvePost(Group $group, Post $post): RedirectResponse
    {
        $user = auth()->user();

        if (! $group->userCanModerate($user)) {
            abort(403, 'You do not have permission to approve posts.');
        }

        $post->update([
            'approval_status' => 'approved',
            'approved_at' => now(),
            'approved_by' => $user->id,
        ]);

        return back()->with('success', 'Post approved successfully!');
    }

    public function rejectPost(Group $group, Post $post): RedirectResponse
    {
        $user = auth()->user();

        if (! $group->userCanModerate($user)) {
            abort(403, 'You do not have permission to reject posts.');
        }

        $post->update([
            'approval_status' => 'rejected',
            'approved_by' => $user->id,
        ]);

        return back()->with('success', 'Post rejected.');
    }

    public function search(Request $request)
    {
        $query = $request->get('q', '');

        if (empty($query) || strlen($query) < 1) {
            return response()->json([
                'success' => true,
                'groups' => [],
            ]);
        }

        $user = $request->user();

        $groups = Group::with(['creator:id,name', 'organization:id,name,slug'])
            ->where('status', 'active')
            ->where('visibility', 'public')
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('description', 'like', "%{$query}%");
            })
            ->withCount('activeMembers')
            ->orderBy('name')
            ->limit(10)
            ->get()
            ->map(function ($group) use ($user) {
                return [
                    'id' => $group->id,
                    'name' => $group->name,
                    'slug' => $group->slug,
                    'description' => $group->description ? Str::limit($group->description, 100) : null,
                    'logo_url' => $group->logo ? Storage::disk('public')->url($group->logo) : null,
                    'active_members_count' => $group->active_members_count,
                    'visibility' => $group->visibility,
                    'is_member' => $user ? $group->isMember($user) : false,
                    'organization' => $group->organization ? [
                        'id' => $group->organization->id,
                        'name' => $group->organization->name,
                    ] : null,
                ];
            });

        return response()->json([
            'success' => true,
            'groups' => $groups,
        ]);
    }

    /**
     * Build normalized feed for group posts.
     *
     * @return array<int, array<string, mixed>>
     */
    protected function buildGroupFeed(Group $group, ?User $user): array
    {
        $posts = $group->posts()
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
            ->where('approval_status', 'approved')
            ->published()
            ->latest('published_at')
            ->take(50)
            ->get();

        return $posts->map(fn (Post $post) => $this->presentPost($post, $user))->values()->all();
    }

    /**
     * Build paginated feed for group posts (used with Inertia::scroll).
     */
    protected function buildPaginatedGroupFeed(Group $group, ?User $user): \Illuminate\Pagination\LengthAwarePaginator
    {
        $posts = $group->posts()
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
            ->where('approval_status', 'approved')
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
     * Get post composer options for a group.
     *
     * @return array<string, mixed>
     */
    protected function groupPostComposerOptions(Group $group, User $user): array
    {
        $visibilityOptions = [
            [
                'value' => 'group_members_only',
                'label' => 'Group Members',
                'description' => 'Only members of this group can see this post.',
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

        $groupMethod = PostMethod::query()->bySlug('group')->first();

        // First try to get group-specific tags, fallback to all active tags
        $tags = collect();
        if ($groupMethod) {
            $tags = Tag::query()
                ->active()
                ->where('post_method_id', $groupMethod->id)
                ->select('id', 'name', 'slug', 'color')
                ->orderBy('name')
                ->get();
        }

        // If no group-specific tags exist, show all active tags
        if ($tags->isEmpty()) {
            $tags = Tag::query()
                ->active()
                ->select('id', 'name', 'slug', 'color')
                ->orderBy('name')
                ->get();
        }

        return [
            'group_id' => $group->id,
            'group_name' => $group->name,
            'default_visibility' => Post::getDefaultVisibility('group'),
            'visibility_options' => $visibilityOptions,
            'tags' => $tags->map(fn ($tag) => $tag->only(['id', 'name', 'slug', 'color']))->all(),
            'requires_approval' => $group->post_approval === 'required',
            'limits' => [
                'images' => 5,
                'attachments' => 10,
            ],
        ];
    }
}
