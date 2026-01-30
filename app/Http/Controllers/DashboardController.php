<?php

namespace App\Http\Controllers;

use App\Models\Attachment;
use App\Models\Group;
use App\Models\Organization;
use App\Models\Post;
use App\Models\PostMethod;
use App\Models\Scholarship;
use App\Models\Share;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $filters = $this->resolveFilters($request);

        return Inertia::render('dashboard', [
            'filters' => $filters,
            'stats' => $this->gatherStats(),
            'feed' => Inertia::scroll(fn () => $this->buildPaginatedFeed($filters, $request->user())),
            'announcements' => [],
            'postComposer' => $this->postComposerOptions($request->user()),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    protected function resolveFilters(Request $request): array
    {
        $type = $request->get('type', 'all');
        $allowedTypes = ['all', 'posts', 'shares', 'scholarships'];
        $orgFilter = $request->string('organization_filter')->trim()->toString();

        return [
            'connected' => $request->boolean('connected'),
            'type' => in_array($type, $allowedTypes, true) ? $type : 'all',
            'organization' => $orgFilter ?: null,
            'with_images' => $request->boolean('with_images'),
            'pinned' => $request->boolean('pinned'),
            'page' => max(1, (int) $request->get('page', 1)),
        ];
    }

    /**
     * @return array<string, int>
     */
    protected function gatherStats(): array
    {
        return [
            'totalPosts' => Post::count(),
            'totalShares' => Share::count(),
            'totalOrganizations' => Organization::count(),
            'totalGroups' => Group::count(),
        ];
    }

    /**
     * Build a paginated feed for infinite scroll.
     *
     * @param  array<string, mixed>  $filters
     */
    protected function buildPaginatedFeed(array $filters, ?User $user): LengthAwarePaginator
    {
        $perPage = 10;
        $page = $filters['page'];

        // Build the combined query for posts and shares
        $items = collect();
        $totalItems = 0;

        if ($filters['type'] === 'all' || $filters['type'] === 'posts') {
            $postsQuery = $this->applyPostFilters($filters, $user);
            $totalItems += $postsQuery->count();

            $posts = (clone $postsQuery)
                ->get()
                ->map(fn (Post $post) => $this->presentPost($post));

            $items = $items->merge($posts);
        }

        if ($filters['type'] === 'all' || $filters['type'] === 'shares') {
            $sharesQuery = $this->applyShareFilters($filters, $user);
            $totalItems += $sharesQuery->count();

            $shares = (clone $sharesQuery)
                ->get()
                ->map(fn (Share $share) => $this->presentShare($share));

            $items = $items->merge($shares);
        }

        // Include scholarships in the feed
        if ($filters['type'] === 'all' || $filters['type'] === 'scholarships') {
            $scholarshipsQuery = $this->applyScholarshipFilters($filters, $user);
            $totalItems += $scholarshipsQuery->count();

            $scholarships = (clone $scholarshipsQuery)
                ->get()
                ->map(fn (Scholarship $scholarship) => $this->presentScholarship($scholarship, $user));

            $items = $items->merge($scholarships);
        }

        // Sort combined items by created_at descending
        $sortedItems = $items->sortByDesc('created_at')->values();

        // Paginate the combined collection
        $paginatedItems = $sortedItems->forPage($page, $perPage);

        return new LengthAwarePaginator(
            $paginatedItems->values(),
            $sortedItems->count(),
            $perPage,
            $page,
            [
                'path' => request()->url(),
                'query' => request()->query(),
            ]
        );
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<int, array<string, mixed>>
     *
     * @deprecated Use buildPaginatedFeed instead
     */
    protected function buildFeed(array $filters, ?User $user): array
    {
        $items = collect();

        if ($filters['type'] === 'all' || $filters['type'] === 'posts') {
            $posts = $this->applyPostFilters($filters, $user)
                ->forPage($filters['page'], 10)
                ->get()
                ->map(fn (Post $post) => $this->presentPost($post));

            $items = $items->merge($posts);
        }

        if ($filters['type'] === 'all' || $filters['type'] === 'shares') {
            $shares = $this->applyShareFilters($filters, $user)
                ->forPage($filters['page'], 10)
                ->get()
                ->map(fn (Share $share) => $this->presentShare($share));

            $items = $items->merge($shares);
        }

        return $items->sortByDesc('created_at')->values()->all();
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    protected function applyPostFilters(array $filters, ?User $user)
    {
        $query = Post::query()
            ->with([
                'user:id,name,username,avatar',
                'organization:id,name,slug,logo',
                'group:id,name,slug,logo',
                'postMethod:id,name,slug',
                'tags:id,name,slug,color',
                'fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'reactions' => fn ($query) => $query->where('user_id', $user?->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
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
            ->latest('id');

        if ($filters['organization']) {
            $query->whereHas('organization', function ($organizationQuery) use ($filters) {
                $organizationQuery->where('slug', $filters['organization']);
            });
        }

        if ($filters['with_images']) {
            $query->whereNotNull('images');
        }

        if ($filters['pinned']) {
            $query->where('is_pinned', true);
        }

        if ($filters['connected']) {
            if ($user) {
                $query->whereHas('user.connections', function ($connectionQuery) use ($user) {
                    $connectionQuery->where('user_connections.connector_id', $user->id);
                });
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        return $query;
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    protected function applyShareFilters(array $filters, ?User $user)
    {
        $query = Share::query()
            ->with([
                'user:id,name,username,avatar',
                'post:id,uuid,title,user_id,organization_id,group_id,published_at,content,visibility,is_pinned,images',
                'post.user:id,name,username,avatar',
                'post.organization:id,name,slug,logo',
                'post.group:id,name,slug,logo',
                'post.tags:id,name,color',
                'post.fileAttachments:id,post_id,original_filename,file_path,file_size,mime_type,file_type',
                'scholarship:id,slug,title,description,provider,amount,deadline,status,application_url,eligibility_criteria,required_documents,created_by',
                'scholarship.creator:id,name,username,avatar',
                'reactions' => fn ($query) => $query->where('user_id', $user?->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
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
            ->visibleTo($user)
            ->latest('created_at');

        if ($filters['organization']) {
            $query->whereHas('post.organization', function ($organizationQuery) use ($filters) {
                $organizationQuery->where('slug', $filters['organization']);
            });
        }

        if ($filters['with_images']) {
            $query->whereHas('post', function ($postQuery) {
                $postQuery->whereNotNull('images');
            });
        }

        if ($filters['pinned']) {
            $query->whereHas('post', function ($postQuery) {
                $postQuery->where('is_pinned', true);
            });
        }

        if ($filters['connected']) {
            if ($user) {
                $query->whereHas('user.connections', function ($connectionQuery) use ($user) {
                    $connectionQuery->where('user_connections.connector_id', $user->id);
                });
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        return $query;
    }

    /**
     * Apply filters for scholarships query.
     *
     * @param  array<string, mixed>  $filters
     * @return \Illuminate\Database\Eloquent\Builder<Scholarship>
     */
    protected function applyScholarshipFilters(array $filters, ?User $user)
    {
        $query = Scholarship::query()
            ->with([
                'creator:id,name,username,avatar,school_id',
                'reactions' => fn ($query) => $query->where('user_id', $user?->id)->select('id', 'reactable_id', 'reactable_type', 'user_id', 'type'),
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
            ->active()
            ->notExpired()
            ->visibleToUser($user)
            ->latest('created_at');

        return $query;
    }

    /**
     * Present a scholarship for the feed.
     */
    protected function presentScholarship(Scholarship $scholarship, ?User $user): array
    {
        $canEditDelete = $user && $user->id === $scholarship->created_by;

        return [
            'id' => $scholarship->id,
            'type' => 'scholarship',
            'created_at' => optional($scholarship->created_at)->toISOString(),
            'data' => [
                'id' => $scholarship->id,
                'slug' => $scholarship->slug,
                'title' => $scholarship->title,
                'description' => $scholarship->description,
                'content' => $scholarship->description,
                'body' => $scholarship->description,
                'provider' => $scholarship->provider,
                'amount' => $scholarship->amount,
                'deadline' => optional($scholarship->deadline)->toISOString(),
                'status' => $scholarship->status,
                'application_url' => $scholarship->application_url,
                'eligibility_criteria' => $scholarship->eligibility_criteria,
                'required_documents' => $scholarship->required_documents,
                'user' => $scholarship->creator ? [
                    'id' => $scholarship->creator->id,
                    'name' => $scholarship->creator->name,
                    'username' => $scholarship->creator->username,
                    'avatar' => $scholarship->creator->avatar ? Storage::disk('public')->url($scholarship->creator->avatar) : null,
                ] : null,
                'visibility' => $scholarship->visibility ?? 'public',
                'reactions_count' => $scholarship->reactions_count ?? 0,
                'comments_count' => $scholarship->comments_count ?? 0,
                'shares_count' => 0,
                'current_user_reaction' => $scholarship->reactions->first()?->type,
                'reaction_counts' => [
                    'like' => $scholarship->likes_count ?? 0,
                    'love' => $scholarship->loves_count ?? 0,
                    'haha' => $scholarship->hahas_count ?? 0,
                    'wow' => $scholarship->wows_count ?? 0,
                    'sad' => $scholarship->sads_count ?? 0,
                    'angry' => $scholarship->angrys_count ?? 0,
                ],
                'can_edit' => $canEditDelete,
                'can_delete' => $canEditDelete,
                'is_saved' => $user ? \Illuminate\Support\Facades\DB::table('saved_scholarships')
                    ->where('user_id', $user->id)
                    ->where('scholarship_id', $scholarship->id)
                    ->exists() : false,
            ],
        ];
    }

    protected function presentPost(Post $post): array
    {
        $user = auth()->user();

        return [
            'id' => $post->id,
            'type' => 'post',
            'created_at' => optional($post->published_at ?? $post->created_at)->toISOString(),
            'data' => [
                'id' => $post->id,
                'uuid' => $post->uuid,
                'title' => $post->title,
                'content' => $post->content,
                'body' => $post->content,
                'type' => $post->type,
                'status' => $post->status,
                'facebook_embed_url' => $post->facebook_embed_url,
                'user' => $post->user ? [
                    'id' => $post->user->id,
                    'name' => $post->user->name,
                    'username' => $post->user->username,
                    'avatar' => $post->user->avatar ? Storage::disk('public')->url($post->user->avatar) : null,
                ] : null,
                'organization' => $post->organization ? [
                    'id' => $post->organization->id,
                    'name' => $post->organization->name,
                    'slug' => $post->organization->slug,
                    'logo' => $post->organization->logo ? Storage::disk('public')->url($post->organization->logo) : null,
                ] : null,
                'group' => $post->group ? [
                    'id' => $post->group->id,
                    'name' => $post->group->name,
                    'slug' => $post->group->slug,
                    'logo' => $post->group->logo ? Storage::disk('public')->url($post->group->logo) : null,
                ] : null,
                'organization_id' => $post->organization_id,
                'group_id' => $post->group_id,
                'post_method' => $post->postMethod ? [
                    'id' => $post->postMethod->id,
                    'name' => $post->postMethod->name,
                    'slug' => $post->postMethod->slug,
                ] : null,
                'is_pinned' => $post->is_pinned,
                'visibility' => $post->visibility,
                'published_at' => optional($post->published_at)->toISOString(),
                'images' => $this->formatImages($post->images ?? []),
                'raw_images' => $post->images ?? [],
                'files' => $post->fileAttachments->map(fn ($attachment) => $this->formatAttachment($attachment))->all(),
                'tags' => $post->tags->map(fn ($tag) => [
                    'id' => $tag->id,
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                    'color' => $tag->color,
                ])->all(),
                'reactions_count' => $post->reactions_count ?? 0,
                'comments_count' => $post->comments_count ?? 0,
                'shares_count' => $post->shares_count ?? 0,
                'current_user_reaction' => $post->reactions->first()?->type,
                'reaction_counts' => [
                    'like' => $post->likes_count ?? 0,
                    'love' => $post->loves_count ?? 0,
                    'haha' => $post->hahas_count ?? 0,
                    'wow' => $post->wows_count ?? 0,
                    'sad' => $post->sads_count ?? 0,
                    'angry' => $post->angrys_count ?? 0,
                ],
                'can_edit' => $user ? $user->id === $post->user_id : false,
                'can_delete' => $user ? $user->id === $post->user_id : false,
                'is_saved' => $user ? $post->isSavedBy($user) : false,
                'is_reported' => $user ? $post->isReportedBy($user) : false,
            ],
        ];
    }

    public function presentShare(Share $share): array
    {
        $user = auth()->user();
        $canEditDelete = $user && $user->id === $share->user_id;

        return [
            'id' => $share->id,
            'type' => 'share',
            'created_at' => optional($share->created_at)->toISOString(),
            'data' => [
                'id' => $share->id,
                'uuid' => $share->uuid,
                'user' => $share->user ? [
                    'id' => $share->user->id,
                    'name' => $share->user->name,
                    'username' => $share->user->username,
                    'avatar' => $share->user->avatar ? Storage::disk('public')->url($share->user->avatar) : null,
                ] : null,
                'author' => $share->user?->name,
                'message' => $share->message,
                'share_type' => $share->share_type,
                'privacy_scope' => $share->privacy_scope,
                'visibility' => $share->privacy_scope === 'friends' ? 'connections_only' : 'public',
                'reactions_count' => $share->reactions_count ?? 0,
                'comments_count' => $share->comments_count ?? 0,
                'current_user_reaction' => $share->reactions->first()?->type,
                'reaction_counts' => [
                    'like' => $share->likes_count ?? 0,
                    'love' => $share->loves_count ?? 0,
                    'haha' => $share->hahas_count ?? 0,
                    'wow' => $share->wows_count ?? 0,
                    'sad' => $share->sads_count ?? 0,
                    'angry' => $share->angrys_count ?? 0,
                ],
                'can_edit' => $canEditDelete,
                'can_delete' => $canEditDelete,
                'is_saved' => $user ? $share->isSavedBy($user) : false,
                'post' => $share->post ? [
                    'id' => $share->post->id,
                    'uuid' => $share->post->uuid,
                    'title' => $share->post->title,
                    'content' => $share->post->content,
                    'user' => $share->post->user ? [
                        'id' => $share->post->user->id,
                        'name' => $share->post->user->name,
                        'username' => $share->post->user->username,
                        'avatar' => $share->post->user->avatar ? Storage::disk('public')->url($share->post->user->avatar) : null,
                    ] : null,
                    'author' => $share->post->user?->name,
                    'organization' => $share->post->organization ? [
                        'id' => $share->post->organization->id,
                        'name' => $share->post->organization->name,
                        'slug' => $share->post->organization->slug,
                        'logo' => $share->post->organization->logo ? Storage::disk('public')->url($share->post->organization->logo) : null,
                    ] : null,
                    'group' => $share->post->group ? [
                        'id' => $share->post->group->id,
                        'name' => $share->post->group->name,
                        'slug' => $share->post->group->slug,
                        'logo' => $share->post->group->logo ? Storage::disk('public')->url($share->post->group->logo) : null,
                    ] : null,
                    'images' => $this->formatImages($share->post->images ?? []),
                    'files' => $share->post->fileAttachments->map(fn ($attachment) => $this->formatAttachment($attachment))->all(),
                ] : null,
                'shared_scholarship' => $share->scholarship ? [
                    'id' => $share->scholarship->id,
                    'slug' => $share->scholarship->slug,
                    'title' => $share->scholarship->title,
                    'description' => $share->scholarship->description,
                    'provider' => $share->scholarship->provider,
                    'amount' => $share->scholarship->amount,
                    'deadline' => optional($share->scholarship->deadline)->toISOString(),
                    'status' => $share->scholarship->status,
                    'application_url' => $share->scholarship->application_url,
                    'eligibility_criteria' => $share->scholarship->eligibility_criteria,
                    'required_documents' => $share->scholarship->required_documents,
                    'creator' => $share->scholarship->creator ? [
                        'id' => $share->scholarship->creator->id,
                        'name' => $share->scholarship->creator->name,
                        'username' => $share->scholarship->creator->username,
                        'avatar' => $share->scholarship->creator->avatar ? Storage::disk('public')->url($share->scholarship->creator->avatar) : null,
                    ] : null,
                ] : null,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function formatAttachment(Attachment $attachment): array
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
     * @param  array<int, string>  $images
     * @return array<int, string>
     */
    protected function formatImages(array $images): array
    {
        return collect($images)
            ->filter()
            ->map(fn ($path) => Storage::disk('public')->url($path))
            ->values()
            ->all();
    }

    /**
     * @return array<string, mixed>
     */
    public function postComposerOptions(?User $user): array
    {
        $visibilityOptions = [
            [
                'value' => 'connections_only',
                'label' => 'Connections',
                'description' => 'Only people connected with you can see this post.',
            ],
            [
                'value' => 'public',
                'label' => 'Public',
                'description' => 'Anyone on or off UniLink can see this post.',
            ],
            [
                'value' => 'same_school_only',
                'label' => 'Same school',
                'description' => 'Limit visibility to students from your school.',
            ],
            [
                'value' => 'same_campus_only',
                'label' => 'Same campus',
                'description' => 'Limit visibility to people from your campus.',
            ],
            [
                'value' => 'private',
                'label' => 'Only me',
                'description' => 'Visible only to you.',
            ],
        ];

        if (! $user) {
            return [
                'default_visibility' => 'public',
                'visibility_options' => $visibilityOptions,
                'organizations' => [],
                'tags' => [],
                'limits' => [
                    'images' => 5,
                    'attachments' => 10,
                ],
            ];
        }

        $organizations = $user->activeOrganizations()
            ->select('organizations.id', 'organizations.name')
            ->orderBy('organizations.name')
            ->get()
            ->map(fn ($organization) => $organization->only(['id', 'name']))
            ->all();

        $userMethod = PostMethod::query()->bySlug('user')->first();

        $tagsQuery = Tag::query()->active()->select('id', 'name', 'slug', 'color')->orderBy('name');

        if ($userMethod) {
            $tagsQuery->where('post_method_id', $userMethod->id);
        }

        return [
            'default_visibility' => Post::getDefaultVisibility('user'),
            'visibility_options' => $visibilityOptions,
            'organizations' => $organizations,
            'tags' => $tagsQuery->get()->map(fn ($tag) => $tag->only(['id', 'name', 'slug', 'color']))->all(),
            'limits' => [
                'images' => 5,
                'attachments' => 10,
            ],
        ];
    }
}
