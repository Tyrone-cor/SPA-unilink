<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the user's profile page.
     */
    public function show(Request $request, ?User $user = null): Response
    {
        // If no user specified, show current user's profile
        $user = $user ?? $request->user();

        // Load user relationships
        $user->load([
            'posts' => function ($query) {
                $query->with(['tags', 'postMethod', 'reactions', 'comments'])
                    ->latest('published_at');
            },
            'shares' => function ($query) {
                $query->where('share_type', 'direct')
                    ->with(['post.user', 'post.tags', 'post.postMethod', 'reactions', 'comments'])
                    ->latest('created_at');
            },
            'activeOrganizations',
            'createdOrganizations',
        ]);

        // Get user statistics
        $stats = [
            'posts_count' => $user->posts()->count(),
            'connections_count' => $user->connections()->count(),
            'connected_with_count' => $user->connections()->count(), // Using same as connections for now
            'organizations_count' => $user->activeOrganizations()->count(),
            'created_organizations_count' => $user->createdOrganizations()->count(),
            'total_likes' => $user->posts()->withCount('reactions')->get()->sum('reactions_count'),
            'total_comments' => $user->posts()->withCount('comments')->get()->sum('comments_count'),
        ];

        // Load school and campus relationships
        $user->load(['school', 'campusRelation']);

        // Format user data for frontend
        $userData = [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'avatar' => $user->avatar ? Storage::disk('public')->url($user->avatar) : null,
            'background_photo' => $user->background_photo ? Storage::disk('public')->url($user->background_photo) : null,
            'bio' => $user->bio ?? null,
            'student_id' => $user->student_id ?? null,
            'role' => $user->role ?? null,
            'created_at' => $user->created_at->format('M Y'),
            'is_own_profile' => auth()->id() === $user->id,
            // Academic information
            'school_id' => $user->school_id,
            'school' => $user->school ? [
                'id' => $user->school->id,
                'name' => $user->school->name,
                'code' => $user->school->code,
            ] : null,
            'campus_id' => $user->campus_id,
            'campus' => $user->campusRelation ? [
                'id' => $user->campusRelation->id,
                'name' => $user->campusRelation->name,
                'code' => $user->campusRelation->code,
            ] : null,
            'course_program' => $user->course_program,
            'year_level' => $user->year_level,
            'section' => $user->section,
            'enrollment_status' => $user->enrollment_status,
            'college_department' => $user->college_department,
            'faculty_id' => $user->faculty_id,
            // Personal information
            'contact_number' => $user->contact_number,
            'address' => $user->address,
            'birthdate' => $user->birthdate ? $user->birthdate->format('M d, Y') : null,
            'phone' => $user->phone,
            // Platform-specific info
            'skills_interests' => $user->skills_interests ?? [],
            'social_links' => $user->social_links ?? [],
            'achievements' => $user->achievements ?? [],
            'profile_visibility' => $user->profile_visibility ?? [],
        ];

        // Combine posts and shares for activity feed
        $activityItems = collect();

        // Add posts
        foreach ($user->posts as $post) {
            $currentUserReaction = $post->reactions()
                ->where('user_id', auth()->id())
                ->first();

            $reactionCounts = [
                'like' => $post->reactions()->where('type', 'like')->count(),
                'love' => $post->reactions()->where('type', 'love')->count(),
                'haha' => $post->reactions()->where('type', 'haha')->count(),
                'wow' => $post->reactions()->where('type', 'wow')->count(),
                'sad' => $post->reactions()->where('type', 'sad')->count(),
                'angry' => $post->reactions()->where('type', 'angry')->count(),
            ];

            $activityItems->push([
                'id' => 'post_'.$post->id,
                'type' => 'post',
                'title' => $post->title,
                'body' => $post->content,
                'published_at' => $post->published_at?->diffForHumans(),
                'timestamp' => $post->published_at,
                'visibility' => $post->visibility,
                'tags' => $post->tags->map(fn ($tag) => [
                    'id' => $tag->id,
                    'label' => $tag->name,
                    'color' => $tag->color,
                ])->toArray(),
                'methodLabel' => $post->postMethod?->name,
                'imageAttachments' => $post->images ? array_map(fn ($img) => [
                    'id' => $post->id.'_'.$img,
                    'url' => Storage::disk('public')->url($img),
                    'type' => 'image',
                ], $post->images) : [],
                'stats' => [
                    'reactions' => $post->reactions->count(),
                    'comments' => $post->comments()->whereNull('parent_id')->count(),
                    'shares' => $post->shares()->count(),
                ],
                'current_user_reaction' => $currentUserReaction?->type,
                'reaction_counts' => $reactionCounts,
                'user' => [
                    'id' => $post->user_id,
                    'name' => $user->name,
                    'avatar' => $user->avatar ? Storage::disk('public')->url($user->avatar) : null,
                ],
            ]);
        }

        // Add shares
        foreach ($user->shares as $share) {
            if ($share->post) {
                $currentUserReaction = $share->reactions()
                    ->where('user_id', auth()->id())
                    ->first();

                $reactionCounts = [
                    'like' => $share->reactions()->where('type', 'like')->count(),
                    'love' => $share->reactions()->where('type', 'love')->count(),
                    'haha' => $share->reactions()->where('type', 'haha')->count(),
                    'wow' => $share->reactions()->where('type', 'wow')->count(),
                    'sad' => $share->reactions()->where('type', 'sad')->count(),
                    'angry' => $share->reactions()->where('type', 'angry')->count(),
                ];

                $activityItems->push([
                    'id' => 'share_'.$share->id,
                    'type' => 'share',
                    'share_message' => $share->message,
                    'title' => $share->post->title,
                    'body' => $share->post->content,
                    'published_at' => $share->created_at->diffForHumans(),
                    'timestamp' => $share->created_at,
                    'visibility' => $share->post->visibility,
                    'tags' => $share->post->tags->map(fn ($tag) => [
                        'id' => $tag->id,
                        'label' => $tag->name,
                        'color' => $tag->color,
                    ])->toArray(),
                    'methodLabel' => $share->post->postMethod?->name,
                    'imageAttachments' => $share->post->images ? array_map(fn ($img) => [
                        'id' => $share->post->id.'_'.$img,
                        'url' => Storage::disk('public')->url($img),
                        'type' => 'image',
                    ], $share->post->images) : [],
                    'stats' => [
                        'reactions' => $share->reactions->count(),
                        'comments' => $share->comments()->whereNull('parent_id')->count(),
                        'shares' => 0,
                    ],
                    'current_user_reaction' => $currentUserReaction?->type,
                    'reaction_counts' => $reactionCounts,
                    'user' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'avatar' => $user->avatar ? Storage::disk('public')->url($user->avatar) : null,
                    ],
                    'original_user' => [
                        'id' => $share->post->user_id,
                        'name' => $share->post->user->name,
                        'avatar' => $share->post->user->avatar ? Storage::disk('public')->url($share->post->user->avatar) : null,
                    ],
                ]);
            }
        }

        // Sort by timestamp (newest first) and paginate
        $activityItems = $activityItems->sortByDesc('timestamp')->values();

        $currentPage = $request->get('page', 1);
        $perPage = 10;
        $recentActivity = $activityItems->slice(($currentPage - 1) * $perPage, $perPage)->values()->toArray();

        return Inertia::render('profile/show', [
            'user' => $userData,
            'stats' => $stats,
            'recentActivity' => $recentActivity,
            'qrCode' => [
                'hasQrCode' => $user->hasQrCode(),
                'url' => $user->getQrCodeUrl(),
                'isProfileComplete' => $user->isProfileComplete(),
                'missingFields' => $user->getMissingProfileFields(),
            ],
        ]);
    }

    /**
     * Upload background photo
     */
    public function uploadBackgroundPhoto(Request $request)
    {
        $request->validate([
            'background_photo' => 'required|image|max:5120', // 5MB max
        ]);

        $user = $request->user();

        // Delete old background photo if exists
        if ($user->background_photo) {
            Storage::disk('public')->delete($user->background_photo);
        }

        // Store new background photo
        $path = $request->file('background_photo')->store('background_photos', 'public');
        $user->background_photo = $path;
        $user->save();

        return back()->with('status', 'background-photo-updated');
    }

    /**
     * Delete background photo
     */
    public function deleteBackgroundPhoto(Request $request)
    {
        $user = $request->user();

        if ($user->background_photo) {
            Storage::disk('public')->delete($user->background_photo);
            $user->background_photo = null;
            $user->save();
        }

        return back()->with('status', 'background-photo-deleted');
    }

    /**
     * Generate QR code for user profile
     */
    public function generateQrCode(Request $request)
    {
        $user = $request->user();

        if (! $user->isProfileComplete()) {
            return back()->with('error', 'Please complete your profile before generating a QR code.');
        }

        if ($user->generateQrCode()) {
            return back()->with('success', 'QR code generated successfully!');
        }

        return back()->with('error', 'Failed to generate QR code. Please try again.');
    }

    /**
     * Download QR code
     */
    public function downloadQrCode(Request $request)
    {
        $user = $request->user();

        if (! $user->hasQrCode()) {
            return back()->with('error', 'QR code not found. Please generate it first.');
        }

        $path = Storage::disk('public')->path($user->qr_code_path);

        return response()->download($path, 'qr_code_'.$user->id.'.png');
    }

}
