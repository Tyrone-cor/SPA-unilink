<?php

namespace App\Http\Controllers;

use App\Http\Requests\Post\StorePostRequest;
use App\Http\Requests\Post\UpdatePostRequest;
use App\Http\Resources\PostResource;
use App\Http\Resources\ShareResource;
use App\Models\Attachment;
use App\Models\Group;
use App\Models\Organization;
use App\Models\Post;
use App\Models\PostMethod;
use App\Models\Share;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PostController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $posts = Post::query()
            ->with([
                'user:id,name',
                'organization:id,name,slug,logo',
                'group:id,name,slug,logo',
                'postMethod:id,name,slug',
                'tags:id,name,slug,color',
                'fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $user->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
            ])
            ->withCount([
                'comments as comments_count' => fn ($query) => $query->whereNull('parent_id'),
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
            ->take(150)
            ->get();

        $shares = Share::query()
            ->with([
                'user:id,name',
                'post.user:id,name',
                'post.organization:id,name,slug,logo',
                'post.group:id,name,slug,logo',
                'post.postMethod:id,name,slug',
                'post.tags:id,name,slug,color',
                'post.fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $user->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
            ])
            ->withCount([
                'comments as comments_count' => fn ($query) => $query->whereNull('parent_id'),
                'reactions',
                'reactions as likes_count' => fn ($query) => $query->where('type', 'like'),
                'reactions as loves_count' => fn ($query) => $query->where('type', 'love'),
                'reactions as hahas_count' => fn ($query) => $query->where('type', 'haha'),
                'reactions as wows_count' => fn ($query) => $query->where('type', 'wow'),
                'reactions as sads_count' => fn ($query) => $query->where('type', 'sad'),
                'reactions as angrys_count' => fn ($query) => $query->where('type', 'angry'),
            ])
            ->where('share_type', 'direct')
            ->visibleTo($user)
            ->whereHas('post', fn ($query) => $query->published())
            ->latest('created_at')
            ->take(150)
            ->get();

        $feedItems = $this->combineFeed($posts, $shares, (int) $request->input('page', 1));

        return Inertia::render('posts/index', [
            'feed' => $feedItems->through(function (array $item) {
                if ($item['type'] === 'post') {
                    return [
                        'type' => 'post',
                        'created_at' => $item['created_at'],
                        'post' => PostResource::make($item['data']),
                    ];
                }

                return [
                    'type' => 'share',
                    'created_at' => $item['created_at'],
                    'share' => ShareResource::make($item['data']),
                ];
            }),
            'meta' => [
                'current_page' => $feedItems->currentPage(),
                'last_page' => $feedItems->lastPage(),
                'total' => $feedItems->total(),
                'per_page' => $feedItems->perPage(),
            ],
        ]);
    }

    public function store(StorePostRequest $request): RedirectResponse|JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        unset($validated['images'], $validated['attachments']);

        $organization = $this->resolveOrganization($validated['organization_id'] ?? null);
        $group = $this->resolveGroup($validated['group_id'] ?? null);

        if ($organization && ! $organization->userCanPost($user)) {
            throw ValidationException::withMessages([
                'organization_id' => 'You are not authorized to post to this organization.',
            ]);
        }

        if ($group && ! $group->hasActiveMember($user)) {
            throw ValidationException::withMessages([
                'group_id' => 'You must be an active member to post in this group.',
            ]);
        }

        $context = $group ? 'group' : ($organization ? 'organization' : 'user');
        $postMethod = PostMethod::query()->firstOrCreate(
            ['slug' => $context],
            [
                'name' => Str::headline($context),
                'description' => null,
                'is_active' => true,
            ],
        );

        $payload = array_merge($validated, [
            'post_method_id' => $postMethod->id,
            'organization_id' => $organization?->id,
            'group_id' => $group?->id,
            'user_id' => $user->id,
            'title' => $validated['title'] ?? '',
            'type' => $validated['type'] ?? 'general',
            'visibility' => $validated['visibility'] ?? Post::getDefaultVisibility($context),
            'status' => $validated['status'] ?? 'published',
            'is_pinned' => $validated['is_pinned'] ?? false,
        ]);

        $images = $this->storeImages($request);
        if (! empty($images)) {
            $payload['images'] = $images;
        }

        [$approval, $needsApproval] = $this->resolveApprovalState($group, $user, $payload['status']);

        $post = Post::create(array_merge($payload, $approval));

        if (! empty($validated['tags'])) {
            $post->tags()->sync($validated['tags']);
        }

        $storedAttachments = $this->storeAttachments($request, $post, $group, $organization);
        if (! empty($storedAttachments)) {
            $post->attachments = collect($storedAttachments)
                ->map(fn ($attachment) => $this->formatAttachmentPayload($attachment))
                ->all();
            $post->save();
        }

        $expectsJson = $request->wantsJson() && ! $request->headers->has('X-Inertia');

        if ($expectsJson) {
            return response()->json([
                'message' => 'Post created successfully.',
                'post' => PostResource::make(
                    $post->load(['user', 'organization', 'group', 'postMethod', 'tags', 'fileAttachments'])
                        ->loadCount(['comments as comments_count' => fn ($query) => $query->whereNull('parent_id'), 'reactions', 'shares'])
                ),
            ], 201);
        }

        $message = $needsApproval ? 'Post submitted for approval.' : 'Post created successfully!';

        return redirect()->route('home')->with('success', $message);
    }

    public function show(Post $post): Response
    {
        $user = auth()->user();

        // Check if post is published
        if ($post->status !== 'published') {
            abort(404, 'Post not found.');
        }

        // Check if post is approved (for group posts)
        if ($post->group_id && $post->approval_status !== 'approved') {
            abort(404, 'Post not found.');
        }

        // Check visibility permissions
        $canView = Post::query()
            ->where('id', $post->id)
            ->visibleToUser($user)
            ->exists();

        if (! $canView) {
            abort(403, 'You do not have permission to view this post.');
        }

        $post->load([
            'user:id,name,username,avatar',
            'organization:id,name,slug,logo',
            'group:id,name,slug,logo',
            'postMethod:id,name,slug',
            'tags:id,name,slug,color',
            'fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
            'reactions' => fn ($query) => $query->where('user_id', $user?->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
        ])
            ->loadCount([
                'comments as comments_count' => fn ($query) => $query->whereNull('parent_id'),
                'reactions',
                'shares',
                'reactions as likes_count' => fn ($query) => $query->where('type', 'like'),
                'reactions as loves_count' => fn ($query) => $query->where('type', 'love'),
                'reactions as hahas_count' => fn ($query) => $query->where('type', 'haha'),
                'reactions as wows_count' => fn ($query) => $query->where('type', 'wow'),
                'reactions as sads_count' => fn ($query) => $query->where('type', 'sad'),
                'reactions as angrys_count' => fn ($query) => $query->where('type', 'angry'),
            ]);

        return Inertia::render('posts/show', [
            'post' => PostResource::make($post),
        ]);
    }

    public function update(UpdatePostRequest $request, Post $post): RedirectResponse|JsonResponse
    {
        $user = $request->user();

        if ($post->user_id !== $user->id) {
            abort(403);
        }

        $validated = $request->validated();

        unset($validated['images'], $validated['attachments'], $validated['remove_images'], $validated['remove_attachments']);

        $organization = $this->resolveOrganization($validated['organization_id'] ?? null);
        $group = $this->resolveGroup($validated['group_id'] ?? null);

        if ($organization && ! $organization->userCanPost($user)) {
            throw ValidationException::withMessages([
                'organization_id' => 'You are not authorized to post to this organization.',
            ]);
        }

        if ($group && ! $group->hasActiveMember($user)) {
            throw ValidationException::withMessages([
                'group_id' => 'You must be an active member to post in this group.',
            ]);
        }

        $context = $group ? 'group' : ($organization ? 'organization' : 'user');

        $organizationId = $request->has('organization_id')
            ? $organization?->id
            : $post->organization_id;

        $groupId = $request->has('group_id')
            ? $group?->id
            : $post->group_id;

        $payload = array_merge($validated, [
            'organization_id' => $organizationId,
            'group_id' => $groupId,
            'title' => $validated['title'] ?? $post->title ?? '',
            'type' => $validated['type'] ?? $post->type,
            'visibility' => $validated['visibility'] ?? $post->visibility,
            'status' => $validated['status'] ?? $post->status,
            'is_pinned' => $validated['is_pinned'] ?? $post->is_pinned,
        ]);

        $images = $this->updateImages($request, $post);
        if ($images !== null) {
            $payload['images'] = $images;
        }

        [$approval] = $this->resolveApprovalState($group, $user, $payload['status']);

        $post->fill(array_merge($payload, $approval));
        $post->save();

        if (! empty($validated['tags'])) {
            $post->tags()->sync($validated['tags']);
        }

        $storedAttachments = $this->updateAttachments($request, $post, $group, $organization);
        if ($storedAttachments !== null) {
            $post->attachments = collect($storedAttachments)
                ->map(fn ($attachment) => $this->formatAttachmentPayload($attachment))
                ->all();
            $post->save();
        }

        // Load relationships for the response
        $post->load(['user', 'organization', 'group', 'postMethod', 'tags', 'fileAttachments'])
            ->loadCount(['comments as comments_count' => fn ($query) => $query->whereNull('parent_id'), 'reactions', 'shares']);

        $expectsJson = $request->wantsJson() && ! $request->headers->has('X-Inertia');

        if ($expectsJson) {
            return response()->json([
                'message' => 'Post updated successfully.',
                'post' => PostResource::make($post),
            ]);
        }

        // For Inertia requests, share the updated post data
        return redirect()->back()->with([
            'success' => 'Post updated successfully.',
            'post' => PostResource::make($post)->resolve(),
        ]);
    }

    public function destroy(Request $request, Post $post): RedirectResponse|JsonResponse
    {
        $user = $request->user();

        if ($post->user_id !== $user->id) {
            abort(403);
        }

        // Load the post author relationship for notification
        $post->load('user');

        // Get all shares of this post before deletion (with user relationship loaded)
        $shares = $post->shares()->with('user')->get();

        // Prepare data for event dispatch (before deletion)
        if ($shares->isNotEmpty()) {
            $sharesData = $shares->map(function ($share) {
                return [
                    'share_id' => $share->id,
                    'share_uuid' => $share->uuid,
                    'user_id' => $share->user_id,
                ];
            })->toArray();

            // Dispatch event with primitive data (not models)
            event(new \App\Events\SharedPostDeleted(
                $post->user->id,
                $post->user->name,
                $post->id,
                $post->title,
                $sharesData
            ));
        }

        // Delete file attachments
        foreach ($post->fileAttachments as $attachment) {
            $attachment->delete();
        }

        // Delete all shares of this post
        foreach ($shares as $share) {
            $share->delete();
        }

        $postId = $post->id;
        $post->delete();

        $expectsJson = $request->wantsJson() && ! $request->headers->has('X-Inertia');

        if ($expectsJson) {
            return response()->json([
                'success' => true,
                'message' => 'Post deleted successfully.',
                'post_id' => $postId,
            ]);
        }

        return redirect()->route('home')->with('success', 'Post deleted successfully.');
    }

    protected function resolveOrganization(?int $organizationId): ?Organization
    {
        if (! $organizationId) {
            return null;
        }

        return Organization::query()->find($organizationId);
    }

    protected function resolveGroup(?int $groupId): ?Group
    {
        if (! $groupId) {
            return null;
        }

        return Group::query()->find($groupId);
    }

    /**
     * @return array{array{approval_status: string, approved_at: ?\Illuminate\Support\Carbon, approved_by: ?int, published_at: ?\Illuminate\Support\Carbon}, bool}
     */
    protected function resolveApprovalState(?Group $group, User $user, string $status): array
    {
        if (! $group) {
            return [[
                'approval_status' => 'approved',
                'approved_at' => now(),
                'approved_by' => $user->id,
                'published_at' => $status === 'published' ? now() : null,
            ], false];
        }

        if ($group->post_approval === 'required' && ! $group->userCanModerate($user)) {
            return [[
                'approval_status' => 'pending',
                'approved_at' => null,
                'approved_by' => null,
                'published_at' => now(),
            ], true];
        }

        return [[
            'approval_status' => 'approved',
            'approved_at' => now(),
            'approved_by' => $user->id,
            'published_at' => $status === 'published' ? now() : null,
        ], false];
    }

    /**
     * @return array<int, string>
     */
    protected function storeImages(StorePostRequest $request): array
    {
        if (! $request->hasFile('images')) {
            return [];
        }

        $paths = [];

        foreach ($request->file('images', []) as $image) {
            if (! $image instanceof UploadedFile) {
                continue;
            }

            $paths[] = $image->store('posts/images', 'public');
        }

        return $paths;
    }

    /**
     * @return array<int, string>|null
     */
    protected function updateImages(UpdatePostRequest $request, Post $post): ?array
    {
        $images = $post->images ?? [];

        $removeImages = $request->input('remove_images', []);
        if (! empty($removeImages)) {
            $images = array_values(array_diff($images, $removeImages));
        }

        if ($request->hasFile('images')) {
            foreach ($request->file('images', []) as $image) {
                if (! $image instanceof UploadedFile) {
                    continue;
                }

                $images[] = $image->store('posts/images', 'public');
            }
        }

        return $images;
    }

    /**
     * @return array<int, Attachment>
     */
    protected function storeAttachments(StorePostRequest|UpdatePostRequest $request, Post $post, ?Group $group, ?Organization $organization): array
    {
        if (! $request->hasFile('attachments')) {
            return [];
        }

        $stored = [];

        foreach ($request->file('attachments', []) as $file) {
            if (! $file instanceof UploadedFile) {
                continue;
            }

            $extension = strtolower($file->getClientOriginalExtension());

            if ($group) {
                if (! $group->allow_file_sharing) {
                    continue;
                }

                $maxSize = max(1, $group->max_file_size_mb ?? 10) * 1024 * 1024;
                if ($file->getSize() > $maxSize) {
                    continue;
                }

                if ($group->allowed_file_types && ! in_array($extension, $group->allowed_file_types, true)) {
                    continue;
                }

                $path = $file->store('groups/attachments', 'public');
            } else {
                $maxSize = 10 * 1024 * 1024;
                $allowedTypes = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'rtf', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'avi', 'mov', 'zip', 'rar', '7z'];

                if ($file->getSize() > $maxSize || ! in_array($extension, $allowedTypes, true)) {
                    continue;
                }

                $directory = $organization ? 'organizations/attachments' : 'posts/attachments';
                $path = $file->store($directory, 'public');
            }

            $stored[] = $post->fileAttachments()->create([
                'filename' => basename($path),
                'original_filename' => $file->getClientOriginalName(),
                'file_path' => $path,
                'file_size' => $file->getSize(),
                'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                'file_type' => $extension,
            ]);
        }

        return $stored;
    }

    /**
     * @return array<int, Attachment>|null
     */
    protected function updateAttachments(UpdatePostRequest $request, Post $post, ?Group $group, ?Organization $organization): ?array
    {
        $removeAttachments = $request->input('remove_attachments', []);

        if (! empty($removeAttachments)) {
            Attachment::query()
                ->where('post_id', $post->id)
                ->whereIn('id', $removeAttachments)
                ->get()
                ->each->delete();
        }

        if (! $request->hasFile('attachments') && empty($removeAttachments)) {
            return null;
        }

        $stored = [];

        foreach ($post->fileAttachments as $attachment) {
            $stored[] = $attachment;
        }

        if ($request->hasFile('attachments')) {
            $newAttachments = $this->storeAttachments($request, $post, $group, $organization);
            foreach ($newAttachments as $attachment) {
                $stored[] = $attachment;
            }
        }

        return $stored;
    }

    /**
     * @return array<string, mixed>
     */
    protected function formatAttachmentPayload(Attachment $attachment): array
    {
        return [
            'id' => $attachment->id,
            'name' => $attachment->original_filename,
            'url' => $attachment->url,
            'size' => $attachment->formatted_size,
            'file_size' => $attachment->file_size,
            'type' => $attachment->file_type,
        ];
    }

    /**
     * @param  Collection<int, Post>  $posts
     * @param  Collection<int, Share>  $shares
     */
    protected function combineFeed(Collection $posts, Collection $shares, int $page): LengthAwarePaginator
    {
        $feed = collect();

        foreach ($posts as $post) {
            $feed->push([
                'type' => 'post',
                'data' => $post,
                'created_at' => optional($post->published_at ?? $post->created_at)->timestamp,
            ]);
        }

        foreach ($shares as $share) {
            $feed->push([
                'type' => 'share',
                'data' => $share,
                'created_at' => optional($share->created_at)->timestamp,
            ]);
        }

        $feed = $feed->sortByDesc('created_at')->values();

        $perPage = 10;
        $total = $feed->count();
        $currentPage = max(1, $page);
        $items = $feed->slice(($currentPage - 1) * $perPage, $perPage);

        return new LengthAwarePaginator($items, $total, $perPage, $currentPage, [
            'path' => request()->url(),
            'query' => request()->query(),
        ]);
    }
}
