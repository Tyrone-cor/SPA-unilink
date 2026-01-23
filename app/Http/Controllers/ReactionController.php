<?php

namespace App\Http\Controllers;

use App\Events\CommentReactionAdded;
use App\Events\PostReactionAdded;
use App\Events\ShareReactionAdded;
use App\Models\Post;
use App\Models\Reaction;
use App\Models\Scholarship;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReactionController extends Controller
{
    public function toggle(Request $request)
    {
        $validated = $request->validate([
            'reactable_id' => 'required|integer',
            'reactable_type' => 'required|string|in:post,comment,share,scholarship',
            'type' => ['required', Rule::in(Reaction::getAvailableTypes())],
        ]);

        $user = $request->user();
        $modelMap = [
            'post' => Post::class,
            'comment' => \App\Models\Comment::class,
            'share' => \App\Models\Share::class,
            'scholarship' => Scholarship::class,
        ];
        $modelClass = $modelMap[$validated['reactable_type']];
        $model = $modelClass::findOrFail($validated['reactable_id']);

        $existingReaction = $model->reactions()
            ->where('user_id', $user->id)
            ->first();

        if ($existingReaction) {
            if ($existingReaction->type === $validated['type']) {
                // Toggle off if clicking the same reaction
                $existingReaction->delete();
                $action = 'removed';
            } else {
                // Update type if different
                $existingReaction->update(['type' => $validated['type']]);
                $action = 'updated';
            }
        } else {
            // Create new reaction
            $reaction = $model->reactions()->create([
                'user_id' => $user->id,
                'type' => $validated['type'],
            ]);
            $action = 'created';

            // Dispatch notification events for new reactions
            $this->dispatchReactionNotification($validated['reactable_type'], $user, $model, $reaction);
        }

        // Return updated counts and current user reaction
        $counts = $model->reactions()
            ->selectRaw('type, count(*) as count')
            ->groupBy('type')
            ->pluck('count', 'type');

        return response()->json([
            'action' => $action,
            'counts' => $counts,
            'current_reaction' => $action === 'removed' ? null : $validated['type'],
        ]);
    }

    private function dispatchReactionNotification(string $type, $user, $model, Reaction $reaction): void
    {
        match ($type) {
            'post' => event(new PostReactionAdded($user, $model, $reaction)),
            'comment' => event(new CommentReactionAdded($user, $model, $reaction)),
            'share' => event(new ShareReactionAdded($user, $model, $reaction)),
            'scholarship' => null, // Scholarships don't dispatch reaction notifications yet
        };
    }
}
