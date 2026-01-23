<?php

namespace App\Events;

use App\Models\Post;
use App\Models\Scholarship;
use App\Models\Share;
use App\Models\User;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PostSharedEvent
{
    use Dispatchable, SerializesModels;

    /**
     * The user who shared.
     */
    public User $user;

    /**
     * The post that was shared (null for scholarship shares).
     */
    public ?Post $post;

    /**
     * The share instance.
     */
    public Share $share;

    /**
     * The scholarship that was shared (null for post shares).
     */
    public ?Scholarship $scholarship;

    /**
     * Create a new event instance.
     */
    public function __construct(User $user, ?Post $post, Share $share, ?Scholarship $scholarship = null)
    {
        $this->user = $user;
        $this->post = $post;
        $this->share = $share;
        $this->scholarship = $scholarship;
    }
}
