<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Group extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'slug',
        'description',
        'logo',
        'cover_image',
        'visibility',
        'post_approval',
        'allow_file_sharing',
        'allowed_file_types',
        'max_file_size_mb',
        'status',
        'created_by',
        'organization_id',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'allowed_file_types' => 'array',
            'allow_file_sharing' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'group_members')
            ->using(GroupMember::class)
            ->withPivot(['role', 'status', 'joined_at'])
            ->withTimestamps();
    }

    public function hasActiveMember(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->members()
            ->where('group_members.user_id', $user->id)
            ->where('group_members.status', 'active')
            ->exists();
    }

    public function userCanModerate(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $this->members()
            ->where('group_members.user_id', $user->id)
            ->whereIn('group_members.role', ['admin', 'moderator'])
            ->where('group_members.status', 'active')
            ->exists();
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopePublic($query)
    {
        return $query->where('visibility', 'public');
    }

    public function scopePrivate($query)
    {
        return $query->where('visibility', 'private');
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }
}
