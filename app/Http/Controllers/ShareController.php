<?php

namespace App\Http\Controllers;

use App\Events\PostSharedEvent;
use App\Models\Post;
use App\Models\Scholarship;
use App\Models\Share;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ShareController extends Controller
{
    /**
     * Share a post to user's timeline
     */
    public function shareToTimeline(Request $request, Post $post)
    {
        $validated = $request->validate([
            'message' => 'nullable|string|max:500',
            'privacy_scope' => 'required|in:public,friends,only_me,custom',
            'visibility' => 'nullable|in:public,connections_only,same_school_only,same_campus_only,private,organization_only,officers_only,group_members_only',
        ]);

        // Check if user already shared this post to timeline
        $existingShare = Share::where('user_id', Auth::id())
            ->where('post_id', $post->id)
            ->where('share_type', 'direct')
            ->first();

        if ($existingShare) {
            return response()->json([
                'success' => false,
                'message' => 'You have already shared this post!',
            ], 422);
        }

        $share = Share::create([
            'user_id' => Auth::id(),
            'post_id' => $post->id,
            'message' => $validated['message'] ?? null,
            'share_type' => 'direct',
            'privacy_scope' => $validated['privacy_scope'],
            'visibility' => $validated['visibility'] ?? null,
        ]);

        // Load all required relationships for proper display
        $share->load([
            'user:id,name,username,avatar',
            'post:id,uuid,title,user_id,organization_id,group_id,published_at,content,visibility,is_pinned,images',
            'post.user:id,name,username,avatar',
            'post.organization:id,name,slug,logo',
            'post.group:id,name,slug,logo',
            'post.tags:id,name,color',
            'post.fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
        ]);

        // Dispatch notification event
        event(new PostSharedEvent(Auth::user(), $post, $share));

        return response()->json([
            'success' => true,
            'message' => 'Post shared successfully!',
            'share' => $this->presentShareForFeed($share),
            'shares_count' => $post->shares()->count(),
        ]);
    }

    /**
     * Share a scholarship to user's timeline
     */
    public function shareScholarshipToTimeline(Request $request, Scholarship $scholarship)
    {
        $validated = $request->validate([
            'message' => 'nullable|string|max:500',
            'privacy_scope' => 'required|in:public,friends,only_me,custom',
            'visibility' => 'nullable|in:public,connections_only,same_school_only,same_campus_only,private,organization_only,officers_only,group_members_only',
        ]);

        // Check if user already shared this scholarship to timeline
        $existingShare = Share::where('user_id', Auth::id())
            ->where('scholarship_id', $scholarship->id)
            ->where('share_type', 'direct')
            ->first();

        if ($existingShare) {
            return response()->json([
                'success' => false,
                'message' => 'You have already shared this scholarship!',
            ], 422);
        }

        $share = Share::create([
            'user_id' => Auth::id(),
            'scholarship_id' => $scholarship->id,
            'post_id' => null,
            'message' => $validated['message'] ?? null,
            'share_type' => 'direct',
            'privacy_scope' => $validated['privacy_scope'],
            'visibility' => $validated['visibility'] ?? null,
        ]);

        // Load relationships for proper display
        $share->load([
            'user:id,name,username,avatar',
            'scholarship:id,slug,title,description,provider,amount,deadline,status,application_url,eligibility_criteria,required_documents,created_by',
            'scholarship.creator:id,name,username,avatar',
        ]);

        // Dispatch notification event for scholarship share
        // Note: PostSharedEvent currently expects a Post, but scholarships don't have posts
        // We'll trigger the event with scholarship data so followers/connections get notified
        if ($scholarship->creator) {
            event(new PostSharedEvent(Auth::user(), null, $share, $scholarship));
        }

        return response()->json([
            'success' => true,
            'message' => 'Scholarship shared successfully!',
            'share' => $this->presentScholarshipShareForFeed($share),
            'shares_count' => $scholarship->shares()->count(),
        ]);
    }

    /**
     * Record external share (social media)
     */
    public function shareExternal(Request $request, Post $post)
    {
        $validated = $request->validate([
            'platform' => 'required|in:facebook,twitter,linkedin,copy_link',
        ]);

        // For external shares, we allow multiple shares to different platforms
        $share = Share::create([
            'user_id' => Auth::id(),
            'post_id' => $post->id,
            'share_type' => $validated['platform'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Share recorded successfully!',
            'shares_count' => $post->shares()->count(),
        ]);
    }

    /**
     * Get shares for a post
     */
    public function getShares(Post $post)
    {
        $shares = $post->shares()
            ->with('user')
            ->where('share_type', 'direct') // Only timeline shares
            ->latest()
            ->paginate(10);

        return response()->json([
            'success' => true,
            'shares' => $shares,
        ]);
    }

    /**
     * Update a share (edit message)
     */
    public function update(Request $request, Share $share)
    {
        // Check if user can edit this share
        if ($share->user_id !== Auth::id() && ! Auth::user()->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized action.',
            ], 403);
        }

        $validated = $request->validate([
            'message' => 'nullable|string|max:500',
            'privacy_scope' => 'sometimes|in:public,friends,only_me,custom',
            'visibility' => 'nullable|in:public,connections_only,same_school_only,same_campus_only,private,organization_only,officers_only,group_members_only',
        ]);

        $updateData = ['message' => $validated['message'] ?? null];

        if (isset($validated['privacy_scope'])) {
            $updateData['privacy_scope'] = $validated['privacy_scope'];
        }

        if (isset($validated['visibility'])) {
            $updateData['visibility'] = $validated['visibility'];
        }

        $share->update($updateData);

        $share->load('user', 'post');

        // Compute a normalized visibility value
        $computedVisibility = null;
        if (isset($validated['visibility'])) {
            $computedVisibility = $validated['visibility'];
        } elseif (isset($validated['privacy_scope'])) {
            $computedVisibility = match ($validated['privacy_scope']) {
                'public' => 'public',
                'friends' => 'connections_only',
                'only_me' => 'private',
                'custom' => $share->visibility ?? ($share->post->visibility ?? 'private'),
                default => 'public',
            };
        } else {
            $computedVisibility = $share->visibility ?? ($share->post->visibility ?? 'public');
        }

        $share->setAttribute('visibility', $computedVisibility);

        return response()->json([
            'success' => true,
            'message' => 'Share updated successfully!',
            'share' => $share,
        ]);
    }

    /**
     * Remove a share
     */
    public function destroy(Share $share)
    {
        // Check if user can delete this share
        if ($share->user_id !== Auth::id() && ! Auth::user()->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized action.',
            ], 403);
        }

        $postId = $share->post_id;
        $share->delete();

        $post = Post::find($postId);

        return response()->json([
            'success' => true,
            'message' => 'Share removed successfully!',
            'shares_count' => $post ? $post->shares()->count() : 0,
            'original_post_id' => $postId,
        ]);
    }

    /**
     * Format a share for the feed in the same structure as DashboardController::presentShare
     */
    protected function presentShareForFeed(Share $share): array
    {
        $canEditDelete = true; // The current user created this share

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
                    'avatar' => $share->user->avatar ? \Storage::disk('public')->url($share->user->avatar) : null,
                ] : null,
                'author' => $share->user?->name,
                'message' => $share->message,
                'share_type' => $share->share_type,
                'privacy_scope' => $share->privacy_scope,
                'visibility' => $visibility,
                'reactions_count' => 0,
                'comments_count' => 0,
                'current_user_reaction' => null,
                'reaction_counts' => [
                    'like' => 0,
                    'love' => 0,
                    'haha' => 0,
                    'wow' => 0,
                    'sad' => 0,
                    'angry' => 0,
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
                        'avatar' => $share->post->user->avatar ? \Storage::disk('public')->url($share->post->user->avatar) : null,
                    ] : null,
                    'author' => $share->post->user?->name,
                    'organization' => $share->post->organization ? [
                        'id' => $share->post->organization->id,
                        'name' => $share->post->organization->name,
                        'slug' => $share->post->organization->slug,
                        'logo' => $share->post->organization->logo ? \Storage::disk('public')->url($share->post->organization->logo) : null,
                    ] : null,
                    'group' => $share->post->group ? [
                        'id' => $share->post->group->id,
                        'name' => $share->post->group->name,
                        'slug' => $share->post->group->slug,
                        'logo' => $share->post->group->logo ? \Storage::disk('public')->url($share->post->group->logo) : null,
                    ] : null,
                    'images' => collect($share->post->images ?? [])->filter()->map(fn ($path) => \Storage::disk('public')->url($path))->values()->all(),
                    'files' => $share->post->fileAttachments->map(fn ($attachment) => [
                        'id' => $attachment->id,
                        'name' => $attachment->original_filename,
                        'url' => $attachment->url,
                        'size' => $attachment->formatted_size ?? null,
                        'file_size' => $attachment->file_size,
                        'type' => $attachment->file_type ?? null,
                    ])->all(),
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
     * Format a scholarship share for the feed
     */
    protected function presentScholarshipShareForFeed(Share $share): array
    {
        $canEditDelete = true; // The current user created this share

        // Compute visibility from privacy_scope
        $visibility = match ($share->privacy_scope) {
            'public' => 'public',
            'friends' => 'connections_only',
            'only_me' => 'private',
            'custom' => $share->visibility ?? ($share->scholarship?->visibility ?? 'public'),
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
                    'avatar' => $share->user->avatar ? \Storage::disk('public')->url($share->user->avatar) : null,
                ] : null,
                'author' => $share->user?->name,
                'message' => $share->message,
                'share_type' => $share->share_type,
                'privacy_scope' => $share->privacy_scope,
                'visibility' => $visibility,
                'reactions_count' => 0,
                'comments_count' => 0,
                'current_user_reaction' => null,
                'reaction_counts' => [
                    'like' => 0,
                    'love' => 0,
                    'haha' => 0,
                    'wow' => 0,
                    'sad' => 0,
                    'angry' => 0,
                ],
                'can_edit' => $canEditDelete,
                'can_delete' => $canEditDelete,
                'shared_scholarship' => $share->scholarship ? [
                    'id' => $share->scholarship->id,
                    'slug' => $share->scholarship->slug,
                    'title' => $share->scholarship->title,
                    'description' => $share->scholarship->description,
                    'provider' => $share->scholarship->provider,
                    'amount' => $share->scholarship->amount,
                    'deadline' => optional($share->scholarship->deadline)->toISOString(),
                    'status' => $share->scholarship->status,
                    'application_url' => $share->scholarship->application_url,
                    'eligibility_criteria' => $share->scholarship->eligibility_criteria,
                    'required_documents' => $share->scholarship->required_documents,
                    'visibility' => $share->scholarship->visibility,
                    'creator' => $share->scholarship->creator ? [
                        'id' => $share->scholarship->creator->id,
                        'name' => $share->scholarship->creator->name,
                        'avatar' => $share->scholarship->creator->avatar ? \Storage::disk('public')->url($share->scholarship->creator->avatar) : null,
                    ] : null,
                ] : null,
            ],
        ];
    }

    /**
     * Display a specific share
     */
    public function show(\App\Models\Share $share)
    {
        // Load necessary relationships
        $share->load([
            'user:id,name,username,avatar',
            'post:id,uuid,title,user_id,organization_id,group_id,published_at,content,visibility,is_pinned,images',
            'post.user:id,name,username,avatar',
            'post.organization:id,name,slug,logo',
            'post.group:id,name,slug,logo',
            'post.tags:id,name,color',
            'post.fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
            'scholarship:id,slug,title,description,provider,amount,deadline,status,application_url,eligibility_criteria,required_documents,visibility',
            'scholarship.creator:id,name,username,avatar',
            'reactions' => fn ($query) => $query->where('user_id', auth()->id())->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
        ]);

        // Count reactions and comments
        $share->loadCount([
            'comments as comments_count' => fn ($commentQuery) => $commentQuery->whereNull('parent_id'),
            'reactions',
            'reactions as likes_count' => fn ($query) => $query->where('type', 'like'),
            'reactions as loves_count' => fn ($query) => $query->where('type', 'love'),
            'reactions as hahas_count' => fn ($query) => $query->where('type', 'haha'),
            'reactions as wows_count' => fn ($query) => $query->where('type', 'wow'),
            'reactions as sads_count' => fn ($query) => $query->where('type', 'sad'),
            'reactions as angrys_count' => fn ($query) => $query->where('type', 'angry'),
        ]);

        // Use DashboardController's presentShare method
        $dashboardController = new DashboardController;
        $presentedShare = $dashboardController->presentShare($share);

        return \Inertia\Inertia::render('shares/show', [
            'share' => $presentedShare,
            'postComposer' => $dashboardController->postComposerOptions(auth()->user()),
        ]);
    }
}
