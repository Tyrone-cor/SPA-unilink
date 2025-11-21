<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class Reaction extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'reactable_type',
        'reactable_id',
        'user_id',
        'type',
    ];

    /**
     * @var array<string, array<string, string>>
     */
    public static array $types = [
        'like' => [
            'label' => 'Like',
            'icon' => 'thumb-up',
        ],
        'love' => [
            'label' => 'Love',
            'icon' => 'heart',
        ],
        'haha' => [
            'label' => 'Haha',
            'icon' => 'face-laugh',
        ],
        'wow' => [
            'label' => 'Wow',
            'icon' => 'face-surprise',
        ],
        'sad' => [
            'label' => 'Sad',
            'icon' => 'face-frown',
        ],
        'angry' => [
            'label' => 'Angry',
            'icon' => 'face-angry',
        ],
    ];

    public function reactable(): MorphTo
    {
        return $this->morphTo();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function getReactionDetails(string $type): array
    {
        return self::$types[$type] ?? self::$types['like'];
    }

    public static function getAvailableTypes(): array
    {
        return array_keys(self::$types);
    }
}
