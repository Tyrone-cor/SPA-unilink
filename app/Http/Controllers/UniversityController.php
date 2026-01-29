<?php

namespace App\Http\Controllers;

use App\Models\Attachment;
use App\Models\Campus;
use App\Models\Post;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class UniversityController extends Controller
{
    /**
     * Image mapping for campuses based on code.
     */
    private array $campusImageMap = [
        'ACCESS' => 'access-campus-1024x576.jpg',
        'ISULAN' => 'isulan-campus-1024x576.jpg',
        'BAGUMBAYAN' => 'bagumbayan-campus_-1024x576.jpg',
        'LUTAYAN' => 'lutayan-campus_-1024x576.jpg',
        'KALAMANSIG' => 'kalamansig-campus_-1024x576.jpg',
        'PALIMBANG' => 'palimbang-campus_-1024x576.jpg',
        'TACURONG' => 'tacurong-campus_-1024x576.jpg',
    ];

    /**
     * Display the main university overview page.
     */
    public function index(): Response|RedirectResponse
    {
        $user = Auth::user();
        $school = $user->school;

        if (! $school) {
            return redirect()->route('profile.show')->with('error', 'Please complete your profile by selecting your school and campus.');
        }

        // Get university statistics
        $stats = [
            'total_students' => $school->users()->count(),
            'total_organizations' => $school->organizations()->where('status', 'active')->count(),
            'total_groups' => $school->groups()->where('status', 'active')->count(),
            'total_campuses' => $school->activeCampuses()->count(),
        ];

        return Inertia::render('university/index', [
            'school' => $this->transformSchool($school),
            'stats' => $stats,
        ]);
    }

    /**
     * Display all campuses for the user's school.
     */
    public function campuses(): Response|RedirectResponse
    {
        $user = Auth::user();
        $school = $user->school;

        if (! $school) {
            return redirect()->route('profile.show')->with('error', 'Please complete your profile by selecting your school and campus.');
        }

        $campuses = $school->activeCampuses()
            ->withCount(['users', 'organizations', 'groups'])
            ->orderByRaw("CASE WHEN name LIKE '%Main Campus%' THEN 0 ELSE 1 END")
            ->orderBy('name')
            ->get()
            ->map(fn ($campus) => $this->transformCampus($campus));

        return Inertia::render('university/campuses', [
            'school' => $this->transformSchool($school),
            'campuses' => $campuses,
        ]);
    }

    /**
     * Display a specific campus page with detailed information.
     */
    public function campus(Campus $campus): Response|RedirectResponse
    {
        $user = Auth::user();

        // Ensure the campus belongs to the user's school
        if ($user->school_id !== $campus->school_id) {
            abort(404);
        }

        // Get all data for tabs
        $organizations = $campus->organizations()
            ->where('status', 'active')
            ->with(['creator'])
            ->withCount('activeMembers')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(fn ($org) => $this->transformOrganization($org));

        $groups = $campus->groups()
            ->where('status', 'active')
            ->with(['creator', 'organization', 'school', 'campus'])
            ->withCount('activeMembers')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(fn ($group) => $this->transformGroup($group));

        $students = $campus->users()
            ->where('role', 'student')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(fn ($student) => $this->transformUser($student));

        // Get organization officers from campus organizations
        $officers = collect();
        $campusOrganizations = $campus->organizations()
            ->where('status', 'active')
            ->with(['creator'])
            ->get();

        foreach ($campusOrganizations as $organization) {
            $orgOfficers = $organization->members()
                ->where('organization_members.status', 'active')
                ->whereNotNull('organization_members.role')
                ->where('organization_members.role', '!=', 'member')
                ->get()
                ->map(function ($user) use ($organization) {
                    $userData = $this->transformUser($user);
                    $userData['organization'] = [
                        'id' => $organization->id,
                        'name' => $organization->name,
                        'slug' => $organization->slug,
                    ];
                    $userData['pivot_role'] = $user->pivot->role;

                    return $userData;
                });
            $officers = $officers->merge($orgOfficers);
        }

        // Get total posts count
        $totalPosts = Post::whereIn('user_id', $campus->users()->pluck('id'))
            ->where('status', 'published')
            ->count();

        // Calculate statistics
        $stats = [
            'total_students' => $students->count(),
            'total_organizations' => $organizations->count(),
            'total_groups' => $groups->count(),
            'total_officers' => $officers->count(),
            'recent_posts' => $totalPosts,
        ];

        return Inertia::render('university/campus', [
            'campus' => $this->transformCampus($campus),
            'stats' => $stats,
            'organizations' => $organizations,
            'groups' => $groups,
            'students' => $students,
            'officers' => $officers,
            'posts' => Inertia::scroll(fn () => $this->buildPaginatedCampusPosts($campus, $user)),
        ]);
    }

    /**
     * Build paginated posts for a campus (used with Inertia::scroll).
     */
    private function buildPaginatedCampusPosts(Campus $campus, ?User $user): \Illuminate\Pagination\LengthAwarePaginator
    {
        $posts = Post::whereIn('user_id', $campus->users()->pluck('id'))
            ->where('status', 'published')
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
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        $posts->through(fn (Post $post) => $this->presentPost($post));

        return $posts;
    }

    /**
     * Display offices and directory for the university.
     */
    public function offices(): Response|RedirectResponse
    {
        $user = Auth::user();
        $school = $user->school;

        if (! $school) {
            return redirect()->route('profile.show')->with('error', 'Please complete your profile by selecting your school and campus.');
        }

        // Placeholder office data - this could be populated from a database in the future
        $offices = [
            [
                'name' => 'Office of the President',
                'description' => 'The highest administrative office of the university.',
                'contact' => 'president@sksu.edu.ph',
                'phone' => '+63 64 477 8442',
            ],
            [
                'name' => 'Office of the Vice President for Academic Affairs',
                'description' => 'Oversees all academic programs and activities.',
                'contact' => 'vpaa@sksu.edu.ph',
                'phone' => '+63 64 477 8442',
            ],
            [
                'name' => 'Office of Student Affairs',
                'description' => 'Handles student services and activities.',
                'contact' => 'osa@sksu.edu.ph',
                'phone' => '+63 64 477 8442',
            ],
            [
                'name' => "Registrar's Office",
                'description' => 'Manages student records and enrollment.',
                'contact' => 'registrar@sksu.edu.ph',
                'phone' => '+63 64 477 8442',
            ],
            [
                'name' => 'Finance Office',
                'description' => 'Handles financial transactions and student accounts.',
                'contact' => 'finance@sksu.edu.ph',
                'phone' => '+63 64 477 8442',
            ],
            [
                'name' => 'Library Services',
                'description' => 'Provides library and information services.',
                'contact' => 'library@sksu.edu.ph',
                'phone' => '+63 64 477 8442',
            ],
        ];

        return Inertia::render('university/offices', [
            'school' => $this->transformSchool($school),
            'offices' => $offices,
        ]);
    }

    /**
     * Get the image path for a campus based on its code.
     */
    private function getCampusImagePath(?string $code): string
    {
        $defaultImage = '/assets/sksu-campuses/access-campus-1024x576.jpg';

        if (! $code) {
            return $defaultImage;
        }

        $imageName = $this->campusImageMap[strtoupper($code)] ?? null;

        return $imageName ? '/assets/sksu-campuses/'.$imageName : $defaultImage;
    }

    /**
     * Transform school data for frontend.
     */
    private function transformSchool($school): array
    {
        return [
            'id' => $school->id,
            'name' => $school->name,
            'code' => $school->code,
            'description' => $school->description,
            'logo' => $school->logo ? Storage::disk('public')->url($school->logo) : null,
            'address' => $school->address,
        ];
    }

    /**
     * Transform campus data for frontend.
     */
    private function transformCampus($campus): array
    {
        $isMainCampus = str_contains(strtolower($campus->name), 'main campus');

        return [
            'id' => $campus->id,
            'name' => $campus->name,
            'code' => $campus->code,
            'description' => $campus->description,
            'address' => $campus->address,
            'is_main_campus' => $isMainCampus,
            'image_path' => $this->getCampusImagePath($campus->code),
            'users_count' => $campus->users_count ?? 0,
            'organizations_count' => $campus->organizations_count ?? 0,
            'groups_count' => $campus->groups_count ?? 0,
        ];
    }

    /**
     * Transform organization data for frontend.
     */
    private function transformOrganization($org): array
    {
        return [
            'id' => $org->id,
            'name' => $org->name,
            'slug' => $org->slug,
            'description' => $org->description,
            'logo' => $org->logo ? Storage::disk('public')->url($org->logo) : null,
            'cover_image' => $org->cover_image ? Storage::disk('public')->url($org->cover_image) : null,
            'active_members_count' => $org->active_members_count ?? 0,
            'creator' => $org->creator ? [
                'id' => $org->creator->id,
                'name' => $org->creator->name,
            ] : null,
        ];
    }

    /**
     * Transform group data for frontend.
     */
    private function transformGroup($group): array
    {
        return [
            'id' => $group->id,
            'name' => $group->name,
            'slug' => $group->slug,
            'description' => $group->description,
            'logo' => $group->logo ? Storage::disk('public')->url($group->logo) : null,
            'cover_image' => $group->cover_image ? Storage::disk('public')->url($group->cover_image) : null,
            'visibility' => $group->visibility,
            'active_members_count' => $group->active_members_count ?? 0,
            'creator' => $group->creator ? [
                'id' => $group->creator->id,
                'name' => $group->creator->name,
            ] : null,
            'organization' => $group->organization ? [
                'id' => $group->organization->id,
                'name' => $group->organization->name,
            ] : null,
            'school' => $group->school ? [
                'id' => $group->school->id,
                'name' => $group->school->name,
                'abbreviation' => $group->school->abbreviation ?? '',
            ] : null,
            'campus' => $group->campus ? [
                'id' => $group->campus->id,
                'name' => $group->campus->name,
            ] : null,
        ];
    }

    /**
     * Transform user data for frontend.
     */
    private function transformUser($user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'avatar' => $user->avatar ? Storage::disk('public')->url($user->avatar) : null,
            'profile_url' => $user->profile_url,
            'course_program' => $user->course_program,
            'year_level' => $user->year_level,
            'college_department' => $user->college_department,
            'is_following' => auth()->user() ? auth()->user()->isFollowingUser($user) : false,
        ];
    }

    /**
     * Transform paginated posts for frontend in FeedItem format.
     */
    private function transformPaginatedPosts($posts): array
    {
        return [
            'data' => $posts->getCollection()->map(fn ($post) => $this->presentPost($post))->toArray(),
            'current_page' => $posts->currentPage(),
            'last_page' => $posts->lastPage(),
            'per_page' => $posts->perPage(),
            'total' => $posts->total(),
            'links' => $posts->linkCollection()->toArray(),
        ];
    }

    /**
     * Present post data in FeedItem format for UnilinkFeed component.
     */
    private function presentPost(Post $post): array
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

    /**
     * Format attachment data for frontend.
     *
     * @return array<string, mixed>
     */
    private function formatAttachment(Attachment $attachment): array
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
     * Format images for frontend.
     *
     * @param  array<int, string>  $images
     * @return array<int, string>
     */
    private function formatImages(array $images): array
    {
        return collect($images)
            ->filter()
            ->map(fn ($path) => Storage::disk('public')->url($path))
            ->values()
            ->all();
    }
}
