<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SavedPostController extends DashboardController
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        if (! $user) {
            abort(403);
        }

        return Inertia::render('posts/saved', [
            'feed' => Inertia::scroll(fn () => $this->buildPaginatedSavedFeed($user)),
            'postComposer' => $this->postComposerOptions($user),
        ]);
    }

    /**
     * Build paginated feed for saved posts and shares (used with Inertia::scroll).
     */
    protected function buildPaginatedSavedFeed($user): \Illuminate\Pagination\LengthAwarePaginator
    {
        // Get saved posts
        $savedPosts = Post::query()
            ->whereHas('savedBy', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })
            ->with([
                'user:id,name,username,avatar',
                'organization:id,name,slug,logo',
                'group:id,name,slug,logo',
                'tags:id,name,color',
                'fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $user->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
                'savedBy' => fn ($query) => $query->where('user_id', $user->id)->select('id', 'post_id', 'user_id'),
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
            ->published()
            ->visibleInFeedForUser($user)
            ->visibleToUser($user)
            ->get();

        // Get saved shares
        $savedShares = \App\Models\Share::query()
            ->whereIn('id', function ($query) use ($user) {
                $query->select('share_id')
                    ->from('saved_shares')
                    ->where('user_id', $user->id);
            })
            ->with([
                'user:id,name,username,avatar',
                'post:id,uuid,title,user_id,organization_id,group_id,published_at,content,visibility,is_pinned,images',
                'post.user:id,name,username,avatar',
                'post.organization:id,name,slug,logo',
                'post.group:id,name,slug,logo',
                'post.tags:id,name,color',
                'post.fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $user->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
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
            ->get();

        // Combine and sort by most recent save date
        $savedPostsData = $savedPosts->map(function ($post) {
            $savedRelation = $post->savedBy->first();

            return (object) [
                'item' => $this->presentPost($post),
                'saved_at' => $savedRelation ? $savedRelation->created_at : $post->created_at,
            ];
        });

        $savedSharesData = $savedShares->map(function ($share) use ($user) {
            $savedAt = \Illuminate\Support\Facades\DB::table('saved_shares')
                ->where('user_id', $user->id)
                ->where('share_id', $share->id)
                ->value('created_at');

            return (object) [
                'item' => $this->presentShare($share),
                'saved_at' => $savedAt ? \Carbon\Carbon::parse($savedAt) : $share->created_at,
            ];
        });

        // Get saved scholarships
        $savedScholarships = \App\Models\Scholarship::query()
            ->whereIn('id', function ($query) use ($user) {
                $query->select('scholarship_id')
                    ->from('saved_scholarships')
                    ->where('user_id', $user->id);
            })
            ->with([
                'creator:id,name,username,avatar',
                'reactions' => fn ($query) => $query->where('user_id', $user->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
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
            ->get();

        $savedScholarshipsData = $savedScholarships->map(function ($scholarship) use ($user) {
            $savedAt = \Illuminate\Support\Facades\DB::table('saved_scholarships')
                ->where('user_id', $user->id)
                ->where('scholarship_id', $scholarship->id)
                ->value('created_at');

            return (object) [
                'item' => $this->presentScholarship($scholarship, $user),
                'saved_at' => $savedAt ? \Carbon\Carbon::parse($savedAt) : $scholarship->created_at,
            ];
        });

        $allSavedItems = $savedPostsData->concat($savedSharesData)->concat($savedScholarshipsData)
            ->sortByDesc('saved_at')
            ->values();

        // Paginate manually
        $perPage = 10;
        $currentPage = request()->get('page', 1);
        $offset = ($currentPage - 1) * $perPage;
        $items = $allSavedItems->slice($offset, $perPage)->pluck('item');

        $paginated = new \Illuminate\Pagination\LengthAwarePaginator(
            $items,
            $allSavedItems->count(),
            $perPage,
            $currentPage,
            ['path' => request()->url()]
        );

        return $paginated;
    }

    public function toggle(Request $request, Post $post): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            abort(403);
        }

        $existing = $post->savedBy()
            ->where('user_id', $user->id)
            ->first();

        if ($existing) {
            $existing->delete();

            return response()->json([
                'success' => true,
                'saved' => false,
                'message' => 'Post removed from your saved list.',
            ]);
        }

        $post->savedBy()->create([
            'user_id' => $user->id,
        ]);

        return response()->json([
            'success' => true,
            'saved' => true,
            'message' => 'Post saved.',
        ]);
    }

    public function toggleShare(Request $request, \App\Models\Share $share): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            abort(403);
        }

        // Save the share itself, not the original post
        $existing = \Illuminate\Support\Facades\DB::table('saved_shares')
            ->where('user_id', $user->id)
            ->where('share_id', $share->id)
            ->first();

        if ($existing) {
            \Illuminate\Support\Facades\DB::table('saved_shares')
                ->where('user_id', $user->id)
                ->where('share_id', $share->id)
                ->delete();

            return response()->json([
                'success' => true,
                'saved' => false,
                'message' => 'Share removed from your saved list.',
            ]);
        }

        \Illuminate\Support\Facades\DB::table('saved_shares')->insert([
            'user_id' => $user->id,
            'share_id' => $share->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'saved' => true,
            'message' => 'Share saved.',
        ]);
    }

    public function toggleScholarship(Request $request, \App\Models\Scholarship $scholarship): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            abort(403);
        }

        // For scholarships, we need to create a saved scholarships table or use saved posts with scholarship support
        // For now, let's create a simple saved_scholarships relationship
        $existing = \Illuminate\Support\Facades\DB::table('saved_scholarships')
            ->where('user_id', $user->id)
            ->where('scholarship_id', $scholarship->id)
            ->first();

        if ($existing) {
            \Illuminate\Support\Facades\DB::table('saved_scholarships')
                ->where('user_id', $user->id)
                ->where('scholarship_id', $scholarship->id)
                ->delete();

            return response()->json([
                'success' => true,
                'saved' => false,
                'message' => 'Scholarship removed from your saved list.',
            ]);
        }

        \Illuminate\Support\Facades\DB::table('saved_scholarships')->insert([
            'user_id' => $user->id,
            'scholarship_id' => $scholarship->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'saved' => true,
            'message' => 'Scholarship saved.',
        ]);
    }
}
