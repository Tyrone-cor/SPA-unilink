<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class SharedPostDeleted
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * The post author's user ID.
     */
    public int $postAuthorId;

    /**
     * The post author's name.
     */
    public string $postAuthorName;

    /**
     * The post ID.
     */
    public int $postId;

    /**
     * The post title.
     */
    public ?string $postTitle;

    /**
     * Array of share data with user information.
     *
     * @var array<int, array{share_id: int, share_uuid: string, user_id: int}>
     */
    public array $sharesData;

    /**
     * Create a new event instance.
     *
     * @param  array<int, array{share_id: int, share_uuid: string, user_id: int}>  $sharesData
     */
    public function __construct(
        int $postAuthorId,
        string $postAuthorName,
        int $postId,
        ?string $postTitle,
        array $sharesData
    ) {
        $this->postAuthorId = $postAuthorId;
        $this->postAuthorName = $postAuthorName;
        $this->postId = $postId;
        $this->postTitle = $postTitle;
        $this->sharesData = $sharesData;
    }
}
