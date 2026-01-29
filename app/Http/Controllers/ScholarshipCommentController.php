<?php

namespace App\Http\Controllers;

use App\Events\CommentReplyAdded;
use App\Models\Comment;
use App\Models\Reaction;
use App\Models\Scholarship;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ScholarshipCommentController extends Controller
{
    /**
     * Get comments for a scholarship with sorting
     */
    public function index(Request $request, int $scholarshipId): JsonResponse
    {
        $scholarship = Scholarship::findOrFail($scholarshipId);
        $sortBy = $request->get('sort', 'most_relevant');

        $query = $scholarship->comments()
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
        $totalCount = $scholarship->comments()->count();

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
    public function store(Request $request, int $scholarshipId): JsonResponse
    {
        $scholarship = Scholarship::findOrFail($scholarshipId);

        $validated = $request->validate([
            'content' => 'required|string|max:1000',
            'parent_id' => 'nullable|exists:comments,id',
        ]);

        $validated['user_id'] = auth()->id();
        $validated['commentable_type'] = Scholarship::class;
        $validated['commentable_id'] = $scholarship->id;

        $comment = Comment::create($validated);
        $comment->load('user:id,name,username,avatar', 'reactions');

        $this->enrichComment($comment, auth()->user());

        // Dispatch notification events for replies
        if ($validated['parent_id'] ?? null) {
            $parentComment = Comment::find($validated['parent_id']);
            if ($parentComment) {
                event(new CommentReplyAdded(auth()->user(), $parentComment, $comment));
            }
        }
        // Note: We could add a ScholarshipCommentAdded event if needed

        return response()->json([
            'success' => true,
            'comment' => $comment,
            'message' => 'Comment added successfully!',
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
}
