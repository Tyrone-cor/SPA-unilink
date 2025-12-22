<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\Reaction;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ReactionController extends Controller
{
    public function toggle(Request $request)
    {
        $validated = $request->validate([
            'reactable_id' => 'required|integer',
            'reactable_type' => 'required|string|in:post,comment,share',
            'type' => ['required', Rule::in(Reaction::getAvailableTypes())],
        ]);

        $user = $request->user();
        $modelMap = [
            'post' => Post::class,
            'comment' => \App\Models\Comment::class,
            'share' => \App\Models\Share::class,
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
            $model->reactions()->create([
                'user_id' => $user->id,
                'type' => $validated['type'],
            ]);
            $action = 'created';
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
}
