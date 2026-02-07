<?php

namespace App\Providers;

use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;

class EventServiceProvider extends ServiceProvider
{
    /**
     * The event to listener mappings for the application.
     *
     * We manually register listeners to prevent issues with auto-discovery
     * finding duplicate listeners in the original-unilink folder.
     *
     * @var array<class-string, array<int, class-string>>
     */
    protected $listen = [
        // Laravel Auth Events
        \Illuminate\Auth\Events\Registered::class => [
            \Illuminate\Auth\Listeners\SendEmailVerificationNotification::class,
        ],
        \App\Events\PostReactionAdded::class => [
            \App\Listeners\SendPostReactionNotification::class,
        ],
        \App\Events\PostCommentAdded::class => [
            \App\Listeners\SendPostCommentNotification::class,
        ],
        \App\Events\PostSharedEvent::class => [
            \App\Listeners\SendPostShareNotification::class,
        ],
        \App\Events\CommentReactionAdded::class => [
            \App\Listeners\SendCommentReactionNotification::class,
        ],
        \App\Events\CommentReplyAdded::class => [
            \App\Listeners\SendCommentReplyNotification::class,
        ],
        \App\Events\ShareReactionAdded::class => [
            \App\Listeners\SendShareReactionNotification::class,
        ],
        \App\Events\ShareCommentAdded::class => [
            \App\Listeners\SendShareCommentNotification::class,
        ],
        \App\Events\UserConnectionCreated::class => [
            \App\Listeners\SendUserConnectionNotification::class,
        ],
        \App\Events\GroupMembershipCreated::class => [
            \App\Listeners\SendGroupMembershipNotification::class,
        ],
        \App\Events\OrganizationMembershipCreated::class => [
            \App\Listeners\SendOrganizationMembershipNotification::class,
        ],
        \App\Events\Chat\MessageSent::class => [
            \App\Listeners\SendNewChatMessageNotification::class,
        ],
        \App\Events\SharedPostDeleted::class => [
            \App\Listeners\SendSharedPostDeletedNotification::class,
        ],
    ];

    /**
     * Register any events for your application.
     */
    public function boot(): void
    {
        //
    }

    /**
     * Determine if events and listeners should be automatically discovered.
     *
     * Disabled to prevent duplicate registration from original-unilink folder.
     */
    public function shouldDiscoverEvents(): bool
    {
        return false;
    }

    /**
     * Get the listener directories that should be used to discover events.
     *
     * @return array<int, string>
     */
    protected function discoverEventsWithin(): array
    {
        // Only discover from the main app Listeners directory
        return [
            $this->app->path('Listeners'),
        ];
    }
}
