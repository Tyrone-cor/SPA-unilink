<?php

namespace App\Http\Controllers;

use App\Events\CommentReplyAdded;
use App\Events\PostCommentAdded;
use App\Models\Comment;
use App\Models\Post;
use App\Models\Reaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CommentController extends Controller
{
    /**
     * Get comments for a post with sorting
     */
    public function index(Request $request, Post $post): JsonResponse
    {
        $sortBy = $request->get('sort', 'most_relevant');

        $query = $post->comments()
            ->with(['user:id,name,username,avatar', 'reactions'])
            ->whereNull('parent_id');

        $this->applySorting($query, $sortBy);

        $comments = $query->get();

        // Add reaction data for current user and load nested replies recursively
        $user = auth()->user();
        $comments->each(function ($comment) use ($user, $sortBy) {
            $this->enrichComment($comment, $user);
            $this->loadRepliesRecursively($comment, $user, $sortBy);
        });

        // Count total comments including nested replies
        $totalCount = $this->countAllCommentsInPost($post);

        return response()->json([
            'success' => true,
            'comments' => $comments,
            'sort' => $sortBy,
            'total' => $totalCount,
        ]);
    }

    /**
     * Store a newly created comment.
     */
    public function store(Request $request, Post $post): JsonResponse
    {
        $validated = $request->validate([
            'content' => 'required|string|max:1000',
            'parent_id' => 'nullable|exists:comments,id',
        ]);

        $validated['user_id'] = auth()->id();
        $validated['commentable_type'] = Post::class;
        $validated['commentable_id'] = $post->id;

        $comment = Comment::create($validated);
        $comment->load('user:id,name,username,avatar', 'reactions');

        $this->enrichComment($comment, auth()->user());

        // Dispatch notification events
        if ($validated['parent_id'] ?? null) {
            // This is a reply to a comment
            $parentComment = Comment::find($validated['parent_id']);
            if ($parentComment) {
                event(new CommentReplyAdded(auth()->user(), $parentComment, $comment));
            }
        } else {
            // This is a direct comment on the post
            event(new PostCommentAdded(auth()->user(), $post, $comment));
        }

        return response()->json([
            'success' => true,
            'comment' => $comment,
            'message' => 'Comment added successfully!',
        ]);
    }

    /**
     * Update the specified comment.
     */
    public function update(Request $request, Comment $comment): JsonResponse
    {
        // Check if user can edit this comment
        if ($comment->user_id !== auth()->id() && ! auth()->user()?->isAdmin()) {
            abort(403, 'Unauthorized action.');
        }

        $validated = $request->validate([
            'content' => 'required|string|max:1000',
        ]);

        $comment->update($validated);
        $comment->load('user:id,name,username,avatar', 'reactions');

        $this->enrichComment($comment, auth()->user());

        return response()->json([
            'success' => true,
            'comment' => $comment,
            'message' => 'Comment updated successfully!',
        ]);
    }

    /**
     * Remove the specified comment.
     */
    public function destroy(Comment $comment): JsonResponse
    {
        // Check if user can delete this comment
        if ($comment->user_id !== auth()->id() && ! auth()->user()?->isAdmin()) {
            abort(403, 'Unauthorized action.');
        }

        $comment->delete();

        return response()->json([
            'success' => true,
            'message' => 'Comment deleted successfully!',
        ]);
    }

    /**
     * Toggle like on a comment
     */
    public function toggleLike(Comment $comment): JsonResponse
    {
        $user = auth()->user();
        $existingReaction = $comment->reactions()->where('user_id', $user->id)->first();

        if ($existingReaction) {
            $existingReaction->delete();
            $liked = false;
        } else {
            $comment->reactions()->create([
                'user_id' => $user->id,
                'type' => 'like',
            ]);
            $liked = true;
        }

        return response()->json([
            'success' => true,
            'liked' => $liked,
            'likes_count' => $comment->reactions()->where('type', 'like')->count(),
            'reactions_count' => $comment->reactions()->count(),
        ]);
    }

    /**
     * Apply sorting to comment query
     */
    private function applySorting($query, string $sortBy): void
    {
        switch ($sortBy) {
            case 'newest':
                $query->latest('created_at');
                break;
            case 'oldest':
                $query->oldest('created_at');
                break;
            case 'most_relevant':
            default:
                // Most relevant: sort by likes count desc, then by newest
                $query->withCount(['reactions as likes_count' => fn ($q) => $q->where('type', 'like')])
                    ->orderByDesc('likes_count')
                    ->latest('created_at');
                break;
        }
    }

    /**
     * Enrich comment with additional data
     */
    private function enrichComment(Comment $comment, $user): void
    {
        $comment->is_liked_by_user = $comment->isLikedBy($user);
        $comment->likes_count = $comment->reactions()->where('type', 'like')->count();
        $comment->user_reaction = $comment->getUserReaction($user);
        $comment->reactions_count = $comment->reactions()->count();

        // Add reaction type counts
        $reactionCounts = $comment->reactions()
            ->selectRaw('type, COUNT(*) as count')
            ->groupBy('type')
            ->pluck('count', 'type')
            ->toArray();

        // Ensure all reaction keys exist for UI consumption
        foreach (Reaction::getAvailableTypes() as $type) {
            $reactionCounts[$type] = $reactionCounts[$type] ?? 0;
        }

        $comment->reaction_counts = $reactionCounts;

        // Add organization role identifier if applicable (only if comment has a user)
        if ($comment->user) {
            $comment->organization_role_identifier = $comment->getOrganizationRoleIdentifier($comment->user);
        } else {
            $comment->organization_role_identifier = null;
        }

        // Format avatar URL
        if ($comment->user && $comment->user->avatar) {
            $comment->user->avatar_url = Storage::disk('public')->url($comment->user->avatar);
        }
    }

    private function loadRepliesRecursively(Comment $comment, $user, string $sortBy): void
    {
        $replies = $comment->replies()
            ->with(['user:id,name,username,avatar', 'reactions'])
            ->tap(fn ($query) => $this->applySorting($query, $sortBy))
            ->get();

        $replies->each(function (Comment $reply) use ($user, $sortBy) {
            $this->enrichComment($reply, $user);
            $this->loadRepliesRecursively($reply, $user, $sortBy);
        });

        $comment->setRelation('replies', $replies);
    }

    /**
     * Count all comments for a post including nested replies
     */
    private function countAllCommentsInPost(Post $post): int
    {
        return $post->comments()->count();
    }
}
