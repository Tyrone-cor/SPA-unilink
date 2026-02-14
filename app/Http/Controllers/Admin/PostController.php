<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Post;
use App\Services\Admin\AuditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PostController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Post::query()
            ->with(['user:id,name,username,avatar', 'organization:id,name,slug', 'tags:id,name,slug,color']);

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%");
            });
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        if ($type = $request->string('type')->trim()->toString()) {
            $query->where('type', $type);
        }

        if ($visibility = $request->string('visibility')->trim()->toString()) {
            $query->where('visibility', $visibility);
        }

        $sortField = $request->get('sort', 'created_at');
        $sortDir = $request->get('direction', 'desc');
        $allowedSorts = ['title', 'status', 'visibility', 'created_at', 'updated_at'];
        if (in_array($sortField, $allowedSorts, true)) {
            $query->orderBy($sortField, $sortDir === 'asc' ? 'asc' : 'desc');
        }

        $posts = $query->withCount(['comments', 'reactions'])->paginate(20)->withQueryString();

        return Inertia::render('admin/Posts/Index', [
            'posts' => $posts,
            'filters' => $request->only(['search', 'status', 'type', 'visibility', 'sort', 'direction']),
        ]);
    }

    public function show(string $uuid): Response
    {
        $post = Post::where('uuid', $uuid)
            ->with(['user:id,name,username,avatar', 'organization:id,name', 'tags:id,name,slug,color'])
            ->withCount(['comments', 'reactions', 'shares'])
            ->firstOrFail();

        return Inertia::render('admin/Posts/Show', ['post' => $post]);
    }

    public function update(Request $request, string $uuid): RedirectResponse
    {
        $post = Post::where('uuid', $uuid)->firstOrFail();
        $oldValues = $post->only(['status', 'visibility', 'is_pinned']);

        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:published,draft,archived'],
            'visibility' => ['sometimes', 'string'],
            'is_pinned' => ['sometimes', 'boolean'],
        ]);

        $post->update($validated);

        AuditService::logUpdate($post, "Updated post: {$post->title}", $oldValues);

        return back()->with('success', 'Post updated successfully.');
    }

    public function destroy(string $uuid): RedirectResponse
    {
        $post = Post::where('uuid', $uuid)->firstOrFail();

        AuditService::logDelete($post, "Deleted post: {$post->title}");

        $post->delete();

        return redirect()->route('admin.posts.index')->with('success', 'Post deleted successfully.');
    }
}
