<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Organization extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'slug',
        'description',
        'about',
        'founded_date',
        'logo',
        'cover_image',
        'email',
        'phone',
        'website',
        'social_links',
        'contact_info',
        'status',
        'is_page_mode',
        'allow_public_posts',
        'created_by',
        'school_id',
        'campus_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'social_links' => 'array',
            'contact_info' => 'array',
            'is_page_mode' => 'boolean',
            'allow_public_posts' => 'boolean',
            'founded_date' => 'date',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function school(): BelongsTo
    {
        return $this->belongsTo(School::class);
    }

    public function campus(): BelongsTo
    {
        return $this->belongsTo(Campus::class);
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'organization_members')
            ->using(OrganizationMember::class)
            ->withPivot(['role', 'custom_role_title', 'status', 'joined_at'])
            ->withTimestamps();
    }

    public function activeMembers(): BelongsToMany
    {
        return $this->members()->wherePivot('status', 'active');
    }

    public function officers(): BelongsToMany
    {
        return $this->members()->whereIn('organization_members.role', [
            'president', 'vice_president', 'secretary', 'treasurer', 'officer',
        ]);
    }

    public function president(): BelongsToMany
    {
        return $this->members()->where('organization_members.role', 'president');
    }

    public function followers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'organization_followers')
            ->withTimestamps();
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    public function groups(): HasMany
    {
        return $this->hasMany(Group::class);
    }

    public function isFollowedBy(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->followers()->where('user_id', $user->id)->exists();
    }

    public function userCanPost(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        // If page mode and public posts allowed, any follower can post
        if ($this->is_page_mode && $this->allow_public_posts && $this->isFollowedBy($user)) {
            return true;
        }

        // Creator can always post
        if ($this->created_by === $user->id) {
            return true;
        }

        // Officers can post
        return $this->members()
            ->where('organization_members.user_id', $user->id)
            ->where('organization_members.status', 'active')
            ->whereIn('organization_members.role', ['president', 'vice_president', 'secretary', 'treasurer', 'officer'])
            ->exists();
    }

    public function isMember(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->members()
            ->where('organization_members.user_id', $user->id)
            ->where('organization_members.status', 'active')
            ->exists();
    }

    public function isOfficer(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->officers()
            ->where('organization_members.user_id', $user->id)
            ->where('organization_members.status', 'active')
            ->exists();
    }

    public function isPresident(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->president()
            ->where('organization_members.user_id', $user->id)
            ->exists();
    }

    public function getMemberRole(?User $user): ?string
    {
        if (! $user) {
            return null;
        }

        $member = $this->members()
            ->where('organization_members.user_id', $user->id)
            ->first();

        return $member?->pivot?->role;
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopePageMode($query)
    {
        return $query->where('is_page_mode', true);
    }

    public function scopeOrganizationMode($query)
    {
        return $query->where('is_page_mode', false);
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }
}
