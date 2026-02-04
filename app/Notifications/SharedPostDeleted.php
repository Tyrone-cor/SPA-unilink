<?php

namespace App\Notifications;

use App\Models\User;

class SharedPostDeleted extends BaseNotification
{
    /**
     * The post author's user ID.
     */
    protected int $postAuthorId;

    /**
     * The post author's name.
     */
    protected string $postAuthorName;

    /**
     * The deleted post ID.
     */
    protected int $postId;

    /**
     * The deleted post title.
     */
    protected ?string $postTitle;

    /**
     * The share ID.
     */
    protected int $shareId;

    /**
     * The share UUID.
     */
    protected string $shareUuid;

    /**
     * Create a new notification instance.
     */
    public function __construct(
        int $postAuthorId,
        string $postAuthorName,
        int $postId,
        ?string $postTitle,
        int $shareId,
        string $shareUuid
    ) {
        // Fetch the full User model for the actor to ensure all required properties are available
        $this->actor = User::findOrFail($postAuthorId);

        $this->postAuthorId = $postAuthorId;
        $this->postAuthorName = $postAuthorName;
        $this->postId = $postId;
        $this->postTitle = $postTitle;
        $this->shareId = $shareId;
        $this->shareUuid = $shareUuid;
    }

    public function getType(): string
    {
        return 'shared_post_deleted';
    }

    public function getMessage(): string
    {
        return "A post you shared has been removed by {$this->postAuthorName}";
    }

    public function getUrl(): string
    {
        // Since the post is deleted, redirect to home/feed
        return route('home');
    }

    /**
     * @return array<string, mixed>
     */
    protected function getAdditionalData(): array
    {
        return [
            'post_id' => $this->postId,
            'post_title' => $this->postTitle,
            'share_id' => $this->shareId,
            'share_uuid' => $this->shareUuid,
        ];
    }
}
