<?php

namespace App\Http\Controllers;

use App\Models\Attachment;
use App\Models\Post;
use App\Models\Share;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile page.
     */
    public function show(Request $request, ?User $user = null): Response
    {
        // If no user specified, show current user's profile
        $profileUser = $user ?? $request->user();
        $currentUser = $request->user();

        // Load user relationships
        $profileUser->load([
            'activeOrganizations',
            'createdOrganizations',
        ]);

        // Get user statistics
        $stats = [
            'posts_count' => $profileUser->posts()->count(),
            'connections_count' => $profileUser->connections()->count(),
            'connected_with_count' => $profileUser->connections()->count(), // Using same as connections for now
            'organizations_count' => $profileUser->activeOrganizations()->count(),
            'created_organizations_count' => $profileUser->createdOrganizations()->count(),
            'total_likes' => $profileUser->posts()->withCount('reactions')->get()->sum('reactions_count'),
            'total_comments' => $profileUser->posts()->withCount('comments')->get()->sum('comments_count'),
        ];

        // Load school and campus relationships
        $profileUser->load(['school', 'campusRelation']);

        // Determine connection status
        $isConnected = false;
        $isFollowing = false;

        if ($currentUser && ! $profileUser->is($currentUser)) {
            $isConnected = $currentUser->isConnectedWith($profileUser);
            $isFollowing = $currentUser->isFollowingUser($profileUser);
        }

        // Format user data for frontend
        $userData = [
            'id' => $profileUser->id,
            'name' => $profileUser->name,
            'username' => $profileUser->username,
            'email' => $profileUser->email,
            'avatar' => $profileUser->avatar ? Storage::disk('public')->url($profileUser->avatar) : null,
            'background_photo' => $profileUser->background_photo ? Storage::disk('public')->url($profileUser->background_photo) : null,
            'bio' => $profileUser->bio ?? null,
            'student_id' => $profileUser->student_id ?? null,
            'role' => $profileUser->role ?? null,
            'created_at' => $profileUser->created_at->format('M Y'),
            'is_own_profile' => auth()->id() === $profileUser->id,
            'is_connected' => $isConnected,
            'is_following' => $isFollowing,
            // Academic information
            'school_id' => $profileUser->school_id,
            'school' => $profileUser->school ? [
                'id' => $profileUser->school->id,
                'name' => $profileUser->school->name,
                'code' => $profileUser->school->code,
            ] : null,
            'campus_id' => $profileUser->campus_id,
            'campus' => $profileUser->campusRelation ? [
                'id' => $profileUser->campusRelation->id,
                'name' => $profileUser->campusRelation->name,
                'code' => $profileUser->campusRelation->code,
            ] : null,
            'course_program' => $profileUser->course_program,
            'year_level' => $profileUser->year_level,
            'section' => $profileUser->section,
            'enrollment_status' => $profileUser->enrollment_status,
            'college_department' => $profileUser->college_department,
            'faculty_id' => $profileUser->faculty_id,
            // Personal information
            'contact_number' => $profileUser->contact_number,
            'address' => $profileUser->address,
            'birthdate' => $profileUser->birthdate ? $profileUser->birthdate->format('M d, Y') : null,
            'phone' => $profileUser->phone,
            // Platform-specific info
            'skills_interests' => $profileUser->skills_interests ?? [],
            'social_links' => $profileUser->social_links ?? [],
            'achievements' => $profileUser->achievements ?? [],
            'profile_visibility' => $profileUser->profile_visibility ?? [],
        ];

        return Inertia::render('profile/show', [
            'user' => $userData,
            'stats' => $stats,
            'recentActivity' => Inertia::scroll(fn () => $this->buildPaginatedActivity($profileUser)),
            'qrCode' => [
                'hasQrCode' => $profileUser->hasQrCode(),
                'url' => $profileUser->getQrCodeUrl(),
                'isProfileComplete' => $profileUser->isProfileComplete(),
                'missingFields' => $profileUser->getMissingProfileFields(),
            ],
        ]);
    }

    /**
     * Build paginated posts and shares feed for profile (used with Inertia::scroll).
     * Uses the same format as DashboardController and other pages.
     */
    protected function buildPaginatedActivity(User $profileUser): LengthAwarePaginator
    {
        $currentUser = auth()->user();
        $perPage = 10;
        $page = request()->get('page', 1);

        // Get posts
        $posts = $profileUser->posts()
            ->where('status', 'published')
            ->with([
                'user:id,name,username,avatar',
                'organization:id,name,slug,logo',
                'group:id,name,slug,logo',
                'postMethod:id,name,slug',
                'tags:id,name,slug,color',
                'fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $currentUser?->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
            ])
            ->withCount([
                'comments as comments_count' => fn ($commentQuery) => $commentQuery->whereNull('parent_id'),
                'shares',
                'reactions',
                'reactions as likes_count' => fn ($query) => $query->where('type', 'like'),
                'reactions as loves_count' => fn ($query) => $query->where('type', 'love'),
                'reactions as hahas_count' => fn ($query) => $query->where('type', 'haha'),
                'reactions as wows_count' => fn ($query) => $query->where('type', 'wow'),
                'reactions as sads_count' => fn ($query) => $query->where('type', 'sad'),
                'reactions as angrys_count' => fn ($query) => $query->where('type', 'angry'),
            ])
            ->get()
            ->map(fn (Post $post) => $this->presentPost($post, $currentUser));

        // Get shares by this user
        $shares = Share::where('user_id', $profileUser->id)
            ->where('share_type', 'direct')
            ->with([
                'user:id,name,username,avatar',
                'post:id,uuid,title,user_id,organization_id,group_id,published_at,content,visibility,is_pinned,images',
                'post.user:id,name,username,avatar',
                'post.organization:id,name,slug,logo',
                'post.group:id,name,slug,logo',
                'post.tags:id,name,color',
                'post.fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $currentUser?->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
            ])
            ->withCount([
                'comments as comments_count' => fn ($commentQuery) => $commentQuery->whereNull('parent_id'),
                'reactions',
                'reactions as likes_count' => fn ($query) => $query->where('type', 'like'),
                'reactions as loves_count' => fn ($query) => $query->where('type', 'love'),
                'reactions as hahas_count' => fn ($query) => $query->where('type', 'haha'),
                'reactions as wows_count' => fn ($query) => $query->where('type', 'wow'),
                'reactions as sads_count' => fn ($query) => $query->where('type', 'sad'),
                'reactions as angrys_count' => fn ($query) => $query->where('type', 'angry'),
            ])
            ->get()
            ->map(fn (Share $share) => $this->presentShare($share, $currentUser));

        // Combine posts and shares, then sort by created_at descending
        $items = collect()
            ->merge($posts)
            ->merge($shares)
            ->sortByDesc('created_at')
            ->values();

        $totalItems = $items->count();

        // Paginate the combined collection
        $paginatedItems = $items->forPage($page, $perPage)->values();

        return new LengthAwarePaginator(
            $paginatedItems,
            $totalItems,
            $perPage,
            $page,
            [
                'path' => request()->url(),
                'query' => request()->query(),
            ]
        );
    }

    /**
     * Present a post in the standard feed item format.
     */
    protected function presentPost(Post $post, ?User $currentUser): array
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
                'files' => $post->fileAttachments->map(fn (Attachment $attachment) => $this->formatAttachment($attachment))->all(),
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
                'can_edit' => $currentUser ? $currentUser->id === $post->user_id : false,
                'can_delete' => $currentUser ? $currentUser->id === $post->user_id : false,
                'is_saved' => $currentUser ? $post->isSavedBy($currentUser) : false,
                'is_reported' => $currentUser ? $post->isReportedBy($currentUser) : false,
            ],
        ];
    }

    /**
     * Present a share in the standard feed item format (same as DashboardController).
     */
    protected function presentShare(Share $share, ?User $currentUser): array
    {
        $canEditDelete = $currentUser && $currentUser->id === $share->user_id;

        // Compute visibility from privacy_scope
        $visibility = match ($share->privacy_scope) {
            'public' => 'public',
            'friends' => 'connections_only',
            'only_me' => 'private',
            'custom' => $share->visibility ?? ($share->post?->visibility ?? 'private'),
            default => 'public',
        };

        // Override with explicit visibility if set
        if ($share->visibility) {
            $visibility = $share->visibility;
        }

        return [
            'id' => $share->id,
            'type' => 'share',
            'created_at' => optional($share->created_at)->toISOString(),
            'data' => [
                'id' => $share->id,
                'uuid' => $share->uuid,
                'user' => $share->user ? [
                    'id' => $share->user->id,
                    'name' => $share->user->name,
                    'avatar' => $share->user->avatar ? Storage::disk('public')->url($share->user->avatar) : null,
                ] : null,
                'author' => $share->user?->name,
                'message' => $share->message,
                'share_type' => $share->share_type,
                'privacy_scope' => $share->privacy_scope,
                'visibility' => $visibility,
                'reactions_count' => $share->reactions_count ?? 0,
                'comments_count' => $share->comments_count ?? 0,
                'current_user_reaction' => $share->reactions->first()?->type,
                'reaction_counts' => [
                    'like' => $share->likes_count ?? 0,
                    'love' => $share->loves_count ?? 0,
                    'haha' => $share->hahas_count ?? 0,
                    'wow' => $share->wows_count ?? 0,
                    'sad' => $share->sads_count ?? 0,
                    'angry' => $share->angrys_count ?? 0,
                ],
                'can_edit' => $canEditDelete,
                'can_delete' => $canEditDelete,
                'post' => $share->post ? [
                    'id' => $share->post->id,
                    'uuid' => $share->post->uuid,
                    'title' => $share->post->title,
                    'content' => $share->post->content,
                    'visibility' => $share->post->visibility,
                    'published_at' => optional($share->post->published_at)->toISOString(),
                    'user' => $share->post->user ? [
                        'id' => $share->post->user->id,
                        'name' => $share->post->user->name,
                        'avatar' => $share->post->user->avatar ? Storage::disk('public')->url($share->post->user->avatar) : null,
                    ] : null,
                    'author' => $share->post->user?->name,
                    'organization' => $share->post->organization ? [
                        'id' => $share->post->organization->id,
                        'name' => $share->post->organization->name,
                        'slug' => $share->post->organization->slug,
                        'logo' => $share->post->organization->logo ? Storage::disk('public')->url($share->post->organization->logo) : null,
                    ] : null,
                    'group' => $share->post->group ? [
                        'id' => $share->post->group->id,
                        'name' => $share->post->group->name,
                        'slug' => $share->post->group->slug,
                        'logo' => $share->post->group->logo ? Storage::disk('public')->url($share->post->group->logo) : null,
                    ] : null,
                    'images' => $this->formatImages($share->post->images ?? []),
                    'files' => $share->post->fileAttachments->map(fn (Attachment $attachment) => $this->formatAttachment($attachment))->all(),
                    'tags' => $share->post->tags->map(fn ($tag) => [
                        'id' => $tag->id,
                        'name' => $tag->name,
                        'color' => $tag->color,
                    ])->all(),
                ] : null,
            ],
        ];
    }

    /**
     * Format file attachment.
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
     * Format images array to full URLs.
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
     * Upload background photo
     */
    public function uploadBackgroundPhoto(Request $request)
    {
        $request->validate([
            'background_photo' => 'required|image|max:5120', // 5MB max
        ]);

        $user = $request->user();

        // Delete old background photo if exists
        if ($user->background_photo) {
            Storage::disk('public')->delete($user->background_photo);
        }

        // Store new background photo
        $path = $request->file('background_photo')->store('background_photos', 'public');
        $user->background_photo = $path;
        $user->save();

        return back()->with('status', 'background-photo-updated');
    }

    /**
     * Delete background photo
     */
    public function deleteBackgroundPhoto(Request $request)
    {
        $user = $request->user();

        if ($user->background_photo) {
            Storage::disk('public')->delete($user->background_photo);
            $user->background_photo = null;
            $user->save();
        }

        return back()->with('status', 'background-photo-deleted');
    }

    /**
     * Generate QR code for user profile
     */
    public function generateQrCode(Request $request)
    {
        $user = $request->user();

        if (! $user->isProfileComplete()) {
            return back()->with('error', 'Please complete your profile before generating a QR code.');
        }

        if ($user->generateQrCode()) {
            return back()->with('success', 'QR code generated successfully!');
        }

        return back()->with('error', 'Failed to generate QR code. Please try again.');
    }

    /**
     * Download QR code
     */
    public function downloadQrCode(Request $request)
    {
        $user = $request->user();

        if (! $user->hasQrCode()) {
            return back()->with('error', 'QR code not found. Please generate it first.');
        }

        $path = Storage::disk('public')->path($user->qr_code_path);

        return response()->download($path, 'qr_code_'.$user->id.'.png');
    }

    /**
     * Display profile by username.
     */
    public function showByUsername(Request $request, string $username): Response|RedirectResponse
    {
        $user = User::where('username', $username)->first();

        if (! $user) {
            abort(404);
        }

        // Delegate to the existing show method
        return $this->show($request, $user);
    }

    /**
     * Block legacy ID-based profile URL access.
     */
    public function redirectLegacy(int $id): RedirectResponse
    {
        // Return 404 to prevent username enumeration through ID guessing
        abort(404);
    }

    /**
     * Block /profile/{user} access to prevent username enumeration.
     */
    public function redirectToUsername(User $user): RedirectResponse
    {
        // Return 404 to prevent username enumeration through ID guessing
        abort(404);
    }
}
