<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Support\Str;

class Scholarship extends Model
{
    use HasFactory;

    /**
     * Available visibility options for scholarships.
     */
    public const VISIBILITY_OPTIONS = [
        'public',
        'same_school_only',
    ];

    protected $fillable = [
        'title',
        'slug',
        'description',
        'amount',
        'provider',
        'requirements',
        'application_process',
        'application_url',
        'deadline',
        'eligibility_criteria',
        'required_documents',
        'status',
        'visibility',
        'created_by',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'deadline' => 'date',
            'eligibility_criteria' => 'array',
            'required_documents' => 'array',
        ];
    }

    /**
     * Get the route key for the model.
     */
    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    /**
     * Boot the model.
     */
    protected static function boot(): void
    {
        parent::boot();

        static::creating(function ($scholarship) {
            if (empty($scholarship->slug)) {
                $scholarship->slug = static::generateUniqueSlug($scholarship->title);
            }
        });

        static::updating(function ($scholarship) {
            if ($scholarship->isDirty('title') && empty($scholarship->slug)) {
                $scholarship->slug = static::generateUniqueSlug($scholarship->title);
            }
        });
    }

    /**
     * Generate a unique slug from the title.
     */
    protected static function generateUniqueSlug(string $title): string
    {
        $slug = Str::slug($title);
        $originalSlug = $slug;
        $count = 1;

        while (static::where('slug', $slug)->exists()) {
            $slug = $originalSlug.'-'.$count;
            $count++;
        }

        return $slug;
    }

    /**
     * Get the user who created this scholarship
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get all comments for this scholarship
     */
    public function comments(): MorphMany
    {
        return $this->morphMany(Comment::class, 'commentable')->latest();
    }

    /**
     * Get all reactions for this scholarship
     */
    public function reactions(): MorphMany
    {
        return $this->morphMany(Reaction::class, 'reactable');
    }

    /**
     * Get all shares for this scholarship
     */
    public function shares()
    {
        return $this->hasMany(Share::class);
    }

    /**
     * Scope for active scholarships
     *
     * @param  \Illuminate\Database\Eloquent\Builder<Scholarship>  $query
     * @return \Illuminate\Database\Eloquent\Builder<Scholarship>
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope for scholarships that haven't expired
     *
     * @param  \Illuminate\Database\Eloquent\Builder<Scholarship>  $query
     * @return \Illuminate\Database\Eloquent\Builder<Scholarship>
     */
    public function scopeNotExpired($query)
    {
        return $query->where('deadline', '>=', now());
    }

    /**
     * Get the visibility options for scholarships.
     *
     * @return array<string>
     */
    public static function visibilityOptions(): array
    {
        return self::VISIBILITY_OPTIONS;
    }

    /**
     * Get the default visibility for scholarships.
     */
    public static function getDefaultVisibility(): string
    {
        return 'public';
    }

    /**
     * Scope for scholarships visible to a specific user.
     * Applies visibility rules similar to posts.
     *
     * @param  \Illuminate\Database\Eloquent\Builder<Scholarship>  $query
     * @return \Illuminate\Database\Eloquent\Builder<Scholarship>
     */
    public function scopeVisibleToUser($query, ?User $user)
    {
        // If no user, only show public scholarships
        if (! $user) {
            return $query->where('visibility', 'public');
        }

        return $query->where(function ($visibilityQuery) use ($user) {
            // Public scholarships are visible to everyone
            $visibilityQuery->where('visibility', 'public')
                // Creator can always see their own scholarships
                ->orWhere('created_by', $user->id)
                // Same school only: visible to users from the same school
                ->orWhere(function ($sameSchoolQuery) use ($user) {
                    $sameSchoolQuery->where('visibility', 'same_school_only')
                        ->whereHas('creator', function ($creatorQuery) use ($user) {
                            // Only if both users have a school and they match
                            if ($user->school_id) {
                                $creatorQuery->where('school_id', $user->school_id);
                            } else {
                                // User has no school, can't see same_school_only posts
                                $creatorQuery->whereRaw('1 = 0');
                            }
                        });
                });
        });
    }
}
