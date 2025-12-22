<?php

namespace App\Http\Controllers;

use App\Models\Comment;
use App\Models\Share;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ShareCommentController extends Controller
{
    /**
     * Get comments for a share with sorting
     */
    public function index(Request $request, Share $share)
    {
        $sortBy = $request->get('sort', 'most_relevant');

        $query = $share->comments()
            ->with(['user:id,name,avatar', 'reactions'])
            ->whereNull('parent_id');

        $this->applySorting($query, $sortBy);

        $comments = $query->get();

        // Load replies for each comment
        $comments->load(['replies' => function ($query) use ($sortBy) {
            $this->applySorting($query, $sortBy);
            $query->with('user:id,name,avatar', 'reactions');
        }]);

        // Add reaction data for current user
        $user = auth()->user();
        $comments->each(function ($comment) use ($user) {
            $this->enrichComment($comment, $user);

            // Process replies
            if ($comment->replies) {
                $comment->replies->each(function ($reply) use ($user) {
                    $this->enrichComment($reply, $user);
                });
            }
        });

        return response()->json([
            'success' => true,
            'comments' => $comments,
        ]);
    }

    /**
     * Apply sorting to comments query
     */
    private function applySorting($query, string $sortBy)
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
                $query->withCount('reactions')
                    ->orderByDesc('reactions_count')
                    ->latest('created_at');
                break;
        }
    }

    /**
     * Store a newly created comment on a share.
     */
    public function store(Request $request, Share $share)
    {
        $validated = $request->validate([
            'content' => 'required|string|max:1000',
            'parent_id' => 'nullable|exists:comments,id',
        ]);

        $validated['user_id'] = auth()->id();
        $validated['commentable_type'] = Share::class;
        $validated['commentable_id'] = $share->id;

        $comment = Comment::create($validated);
        $comment->load('user', 'reactions');

        $this->enrichComment($comment, auth()->user());

        if ($request->expectsJson()) {
            return response()->json([
                'success' => true,
                'comment' => $comment,
                'comments_count' => $share->comments()->count(),
            ]);
        }

        return back()->with('success', 'Comment added successfully!');
    }

    /**
     * Update the specified comment.
     */
    public function update(Request $request, Comment $comment)
    {
        // Check if user can edit this comment
        if ($comment->user_id !== auth()->id() && ! auth()->user()->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized action.',
            ], 403);
        }

        $validated = $request->validate([
            'content' => 'required|string|max:1000',
        ]);

        $comment->update($validated);
        $comment->load('user', 'reactions');

        return response()->json([
            'success' => true,
            'comment' => $comment,
        ]);
    }

    /**
     * Remove the specified comment.
     */
    public function destroy(Comment $comment)
    {
        // Check if user can delete this comment
        if ($comment->user_id !== auth()->id() && ! auth()->user()->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized action.',
            ], 403);
        }

        $shareId = $comment->commentable_id;
        $comment->delete();

        $share = Share::find($shareId);

        return response()->json([
            'success' => true,
            'message' => 'Comment deleted successfully!',
            'comments_count' => $share ? $share->comments()->count() : 0,
        ]);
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
        $comment->reaction_counts = $comment->reactions()
            ->selectRaw('type, COUNT(*) as count')
            ->groupBy('type')
            ->pluck('count', 'type')
            ->toArray();

        // Format avatar URL
        if ($comment->user && $comment->user->avatar) {
            $comment->user->avatar_url = Storage::disk('public')->url($comment->user->avatar);
        }
    }
}
