<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, TwoFactorAuthenticatable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'bio',
        'avatar',
        'background_photo',
        'phone',
        'student_id',
        'role',
        'qr_code_path',
        'school_id',
        'campus_id',
        'campus',
        'course_program',
        'year_level',
        'section',
        'enrollment_status',
        'college_department',
        'contact_number',
        'address',
        'birthdate',
        'faculty_id',
        'skills_interests',
        'social_links',
        'achievements',
        'profile_visibility',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'birthdate' => 'date',
            'skills_interests' => 'array',
            'social_links' => 'array',
            'achievements' => 'array',
            'profile_visibility' => 'array',
        ];
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    public function organizations(): BelongsToMany
    {
        return $this->belongsToMany(Organization::class, 'organization_members')
            ->using(OrganizationMember::class)
            ->withPivot(['role', 'status', 'joined_at'])
            ->withTimestamps();
    }

    public function activeOrganizations(): BelongsToMany
    {
        return $this->organizations()->wherePivot('status', 'active');
    }

    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class, 'group_members')
            ->using(GroupMember::class)
            ->withPivot(['role', 'status', 'joined_at'])
            ->withTimestamps();
    }

    public function activeGroups(): BelongsToMany
    {
        return $this->groups()->wherePivot('status', 'active');
    }

    public function connections(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_connections', 'connected_id', 'connector_id')
            ->withTimestamps();
    }

    public function shares(): HasMany
    {
        return $this->hasMany(Share::class);
    }

    public function createdOrganizations(): HasMany
    {
        return $this->hasMany(Organization::class, 'created_by');
    }

    public function school()
    {
        return $this->belongsTo(School::class);
    }

    public function campusRelation()
    {
        return $this->belongsTo(Campus::class, 'campus_id');
    }

    public function getProfileVisibility(): array
    {
        return $this->profile_visibility ?? [
            'academic_info' => true,
            'personal_info' => true,
            'skills_interests' => true,
            'social_links' => true,
            'achievements' => true,
        ];
    }

    /**
     * Check if user profile is complete for QR code generation
     */
    public function isProfileComplete(): bool
    {
        // For now, just check if basic fields are filled
        // You can customize this based on your requirements
        return ! empty($this->name) && ! empty($this->email);
    }

    /**
     * Check if user has a QR code
     */
    public function hasQrCode(): bool
    {
        return ! empty($this->qr_code_path) && \Storage::disk('public')->exists($this->qr_code_path);
    }

    /**
     * Get QR code URL
     */
    public function getQrCodeUrl(): ?string
    {
        if ($this->hasQrCode()) {
            return \Storage::disk('public')->url($this->qr_code_path);
        }

        return null;
    }

    /**
     * Generate QR code for user profile
     */
    public function generateQrCode(): bool
    {
        if (! $this->isProfileComplete()) {
            return false;
        }

        try {
            // Endroid QR Code v5: size and margin are constructor parameters
            $qrCode = new \Endroid\QrCode\QrCode(
                data: route('profile.show', $this),
                encoding: new \Endroid\QrCode\Encoding\Encoding('UTF-8'),
                errorCorrectionLevel: \Endroid\QrCode\ErrorCorrectionLevel::Low,
                size: 300,
                margin: 10,
                roundBlockSizeMode: \Endroid\QrCode\RoundBlockSizeMode::Margin,
                foregroundColor: new \Endroid\QrCode\Color\Color(0, 0, 0),
                backgroundColor: new \Endroid\QrCode\Color\Color(255, 255, 255)
            );

            $writer = new \Endroid\QrCode\Writer\PngWriter;
            $result = $writer->write($qrCode);

            // Save QR code
            $filename = 'qr_'.$this->id.'.png';
            $path = 'qrcodes/'.$filename;

            \Storage::disk('public')->put($path, $result->getString());

            $this->qr_code_path = $path;
            $this->save();

            return true;
        } catch (\Exception $e) {
            \Log::error('QR Code generation failed: '.$e->getMessage());

            return false;
        }
    }

    /**
     * Get missing profile fields for QR code generation
     */
    public function getMissingProfileFields(): array
    {
        $missing = [];

        if (empty($this->name)) {
            $missing[] = 'Name';
        }
        if (empty($this->email)) {
            $missing[] = 'Email';
        }

        return $missing;
    }
}
