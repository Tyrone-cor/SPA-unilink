<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserConnection extends Model
{
    use HasFactory;

    protected $table = 'user_connections';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'connector_id',
        'connected_id',
    ];

    public function connector(): BelongsTo
    {
        return $this->belongsTo(User::class, 'connector_id');
    }

    public function connected(): BelongsTo
    {
        return $this->belongsTo(User::class, 'connected_id');
    }
}
