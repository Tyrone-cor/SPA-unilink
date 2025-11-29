<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\ReportedPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ReportedPostController extends Controller
{
    public function store(Request $request, Post $post): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        $user = Auth::user();

        if (! $user) {
            abort(403);
        }

        if ($post->isReportedBy($user)) {
            return response()->json([
                'success' => false,
                'message' => 'You have already reported this post.',
            ], 400);
        }

        ReportedPost::create([
            'post_id' => $post->id,
            'user_id' => $user->id,
            'reason' => $validated['reason'],
            'description' => $validated['description'] ?? null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Post reported successfully. Our team will review it.',
        ]);
    }
}
