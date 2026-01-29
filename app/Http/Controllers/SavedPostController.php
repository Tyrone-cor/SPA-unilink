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
     * Build paginated feed for saved posts (used with Inertia::scroll).
     */
    protected function buildPaginatedSavedFeed($user): \Illuminate\Pagination\LengthAwarePaginator
    {
        $posts = Post::query()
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
            ->latest('published_at')
            ->latest('id')
            ->paginate(10);

        $posts->through(fn (Post $post) => $this->presentPost($post));

        return $posts;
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
}
