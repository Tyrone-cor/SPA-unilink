<?php

use App\Http\Controllers\ChatController;
use App\Http\Controllers\ConnectionController;
use App\Http\Controllers\ConnectionManagementController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GroupController;
use App\Http\Controllers\OrganizationController;
use App\Http\Controllers\OrganizationRequestController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QrCodeController;
use App\Http\Controllers\ReportedPostController;
use App\Http\Controllers\SavedPostController;
use App\Http\Controllers\ScholarshipController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\ShareCommentController;
use App\Http\Controllers\ShareController;
use App\Http\Controllers\SidebarController;
use App\Http\Controllers\UniversityController;
use App\Http\Controllers\UsernameController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/', DashboardController::class)->name('home');
    Route::redirect('/dashboard', '/')->name('dashboard');

    // Search routes
    Route::get('search', [SearchController::class, 'index'])->name('search.index');
    Route::get('api/search/suggestions', [SearchController::class, 'suggestions'])->name('search.suggestions');

    // University routes
    Route::get('university', [UniversityController::class, 'index'])->name('university.index');
    Route::get('university/campuses', [UniversityController::class, 'campuses'])->name('university.campuses');
    Route::get('university/campuses/{campus}', [UniversityController::class, 'campus'])->name('university.campus');
    Route::get('university/offices', [UniversityController::class, 'offices'])->name('university.offices');

    Route::get('posts', [PostController::class, 'index'])->name('posts.index');
    Route::post('posts', [PostController::class, 'store'])->name('posts.store');
    Route::get('posts/{post:uuid}', [PostController::class, 'show'])->name('posts.show');
    Route::put('posts/{post:uuid}', [PostController::class, 'update'])->name('posts.update');
    Route::delete('posts/{post:uuid}', [PostController::class, 'destroy'])->name('posts.destroy');

    // Profile routes - /profile shows own profile, /profile/{id} redirects to username URL
    Route::get('profile', [ProfileController::class, 'show'])->name('profile.show');
    Route::get('profile/{user}', [ProfileController::class, 'redirectToUsername'])->name('profile.redirect');
    Route::patch('profile/background-photo', [ProfileController::class, 'uploadBackgroundPhoto'])->name('profile.background-photo.upload');
    Route::delete('profile/background-photo', [ProfileController::class, 'deleteBackgroundPhoto'])->name('profile.background-photo.delete');
    Route::post('profile/qr-code/generate', [QrCodeController::class, 'generate'])->name('profile.qr-code.generate');
    Route::get('profile/qr-code/download', [QrCodeController::class, 'download'])->name('profile.qr-code.download');

    // Username routes
    Route::get('api/username/check', [UsernameController::class, 'check'])->name('username.check');
    Route::get('api/username/suggestions', [UsernameController::class, 'suggestions'])->name('username.suggestions');
    Route::post('username/confirm', [UsernameController::class, 'confirm'])->name('username.confirm');

    // API Routes for School and Campus
    Route::get('api/schools/{school}/campuses', function ($schoolId) {
        return \App\Models\Campus::where('school_id', $schoolId)->active()->get();
    });

    // Reactions
    Route::post('reactions/toggle', [\App\Http\Controllers\ReactionController::class, 'toggle'])->name('reactions.toggle');

    // Saved posts
    Route::get('saved-posts', [SavedPostController::class, 'index'])->name('saved-posts.index');
    Route::post('posts/{post:uuid}/save', [SavedPostController::class, 'toggle'])->name('posts.save');
    Route::post('shares/{share:uuid}/save', [SavedPostController::class, 'toggleShare'])->name('shares.save');
    Route::post('scholarships/{scholarship:slug}/save', [SavedPostController::class, 'toggleScholarship'])->name('scholarships.save');

    // Share routes
    Route::get('shares/{share:uuid}', [\App\Http\Controllers\ShareController::class, 'show'])->name('shares.show');

    // Reported posts
    Route::post('posts/{post:uuid}/report', [ReportedPostController::class, 'store'])->name('posts.report');

    // Comment routes
    Route::get('posts/{post:uuid}/comments', [\App\Http\Controllers\CommentController::class, 'index'])->name('posts.comments.index');
    Route::post('posts/{post:uuid}/comments', [\App\Http\Controllers\CommentController::class, 'store'])->name('posts.comments.store');
    Route::put('comments/{comment}', [\App\Http\Controllers\CommentController::class, 'update'])->name('comments.update');
    Route::delete('comments/{comment}', [\App\Http\Controllers\CommentController::class, 'destroy'])->name('comments.destroy');
    Route::post('comments/{comment}/like', [\App\Http\Controllers\CommentController::class, 'toggleLike'])->name('comments.like');

    // Share routes
    Route::post('posts/{post:uuid}/share/timeline', [ShareController::class, 'shareToTimeline'])->name('posts.share.timeline');
    Route::post('scholarships/{scholarship:slug}/share/timeline', [ShareController::class, 'shareScholarshipToTimeline'])->name('scholarships.share.timeline');
    Route::post('posts/{post:uuid}/share/external', [ShareController::class, 'shareExternal'])->name('posts.share.external');
    Route::get('posts/{post:uuid}/shares', [ShareController::class, 'getShares'])->name('posts.shares');
    Route::put('shares/{share:uuid}', [ShareController::class, 'update'])->name('shares.update');
    Route::delete('shares/{share:uuid}', [ShareController::class, 'destroy'])->name('shares.destroy');

    // Share comment routes
    Route::get('shares/{share:uuid}/comments', [ShareCommentController::class, 'index'])->name('shares.comments.index');
    Route::post('shares/{share:uuid}/comments', [ShareCommentController::class, 'store'])->name('shares.comments.store');
    Route::put('share-comments/{comment}', [ShareCommentController::class, 'update'])->name('share-comments.update');
    Route::delete('share-comments/{comment}', [ShareCommentController::class, 'destroy'])->name('share-comments.destroy');

    // Connection routes (user following/connecting)
    Route::post('users/{user}/follow', [ConnectionController::class, 'follow'])->name('users.follow');
    Route::delete('users/{user}/unfollow', [ConnectionController::class, 'unfollow'])->name('users.unfollow');
    Route::post('users/{user}/toggle-follow', [ConnectionController::class, 'toggleFollow'])->name('users.toggle-follow');
    Route::get('users/{user}/connections', [ConnectionController::class, 'followers'])->name('users.connections');
    Route::get('users/{user}/connected', [ConnectionController::class, 'following'])->name('users.connected');

    // Connection management routes (my connections)
    Route::get('my/connections', [ConnectionManagementController::class, 'followers'])->name('connection-management.connections');
    Route::get('my/connected-with', [ConnectionManagementController::class, 'following'])->name('connection-management.connected-with');
    Route::get('my/connections/search', [ConnectionManagementController::class, 'searchFollowers'])->name('connection-management.connections.search');
    Route::get('my/connected-with/search', [ConnectionManagementController::class, 'searchFollowing'])->name('connection-management.connected-with.search');

    // Sidebar API routes
    Route::get('api/sidebar/recent-conversations', [SidebarController::class, 'recentConversations'])->name('sidebar.recent-conversations');
    Route::get('api/sidebar/suggested-connections', [SidebarController::class, 'suggestedConnections'])->name('sidebar.suggested-connections');

    // Organization routes
    Route::get('organizations', [OrganizationController::class, 'index'])->name('organizations.index');
    Route::get('organizations/my', [OrganizationController::class, 'my'])->name('organizations.my');
    Route::get('organizations/search', [OrganizationController::class, 'search'])->name('organizations.search');
    Route::get('organizations/create', [OrganizationController::class, 'create'])->name('organizations.create');
    Route::post('organizations', [OrganizationController::class, 'store'])->name('organizations.store');
    Route::get('organizations/{organization}', [OrganizationController::class, 'show'])->name('organizations.show');
    Route::get('organizations/{organization}/page', [OrganizationController::class, 'page'])->name('organizations.page');
    Route::get('organizations/{organization}/edit', [OrganizationController::class, 'edit'])->name('organizations.edit');
    Route::put('organizations/{organization}', [OrganizationController::class, 'update'])->name('organizations.update');
    Route::delete('organizations/{organization}', [OrganizationController::class, 'destroy'])->name('organizations.destroy');

    // Organization membership
    Route::post('organizations/{organization}/join', [OrganizationController::class, 'join'])->name('organizations.join');
    Route::delete('organizations/{organization}/leave', [OrganizationController::class, 'leave'])->name('organizations.leave');

    // Organization following (page mode)
    Route::post('organizations/{organization}/follow', [OrganizationController::class, 'follow'])->name('organizations.follow');
    Route::delete('organizations/{organization}/unfollow', [OrganizationController::class, 'unfollow'])->name('organizations.unfollow');
    Route::get('organizations/{organization}/followers', [OrganizationController::class, 'followers'])->name('organizations.followers');

    // Organization page mode toggle
    Route::post('organizations/{organization}/toggle-page-mode', [OrganizationController::class, 'togglePageMode'])->name('organizations.toggle-page-mode');

    // Organization officers
    Route::get('organizations/{organization}/officers', [OrganizationController::class, 'officers'])->name('organizations.officers');
    Route::post('organizations/{organization}/officers', [OrganizationController::class, 'addOfficer'])->name('organizations.officers.add');
    Route::delete('organizations/{organization}/officers', [OrganizationController::class, 'removeOfficer'])->name('organizations.officers.remove');

    // Organization dashboard
    Route::get('organizations/{organization}/dashboard', [OrganizationController::class, 'dashboard'])->name('organizations.dashboard');

    // Organization requests
    Route::get('organization-requests', [OrganizationRequestController::class, 'index'])->name('organization-requests.index');
    Route::get('organization-requests/create', [OrganizationRequestController::class, 'create'])->name('organization-requests.create');
    Route::post('organization-requests', [OrganizationRequestController::class, 'store'])->name('organization-requests.store');
    Route::get('organization-requests/{organizationRequest}', [OrganizationRequestController::class, 'show'])->name('organization-requests.show');

    // Group routes
    Route::get('groups', [GroupController::class, 'index'])->name('groups.index');
    Route::get('groups/my', [GroupController::class, 'my'])->name('groups.my');
    Route::get('groups/search', [GroupController::class, 'search'])->name('groups.search');
    Route::get('groups/create', [GroupController::class, 'create'])->name('groups.create');
    Route::post('groups', [GroupController::class, 'store'])->name('groups.store');
    Route::get('groups/{group}', [GroupController::class, 'show'])->name('groups.show');
    Route::get('groups/{group}/edit', [GroupController::class, 'edit'])->name('groups.edit');
    Route::put('groups/{group}', [GroupController::class, 'update'])->name('groups.update');
    Route::delete('groups/{group}', [GroupController::class, 'destroy'])->name('groups.destroy');

    // Group membership
    Route::post('groups/{group}/join', [GroupController::class, 'join'])->name('groups.join');
    Route::delete('groups/{group}/leave', [GroupController::class, 'leave'])->name('groups.leave');

    // Group member management
    Route::get('groups/{group}/members', [GroupController::class, 'members'])->name('groups.members');
    Route::post('groups/{group}/members/{user}/approve', [GroupController::class, 'approveMember'])->name('groups.approve-member');
    Route::delete('groups/{group}/members/{user}/reject', [GroupController::class, 'rejectMember'])->name('groups.reject-member');
    Route::delete('groups/{group}/members/{user}/remove', [GroupController::class, 'removeMember'])->name('groups.remove-member');
    Route::patch('groups/{group}/members/{user}/role', [GroupController::class, 'updateMemberRole'])->name('groups.update-member-role');

    // Group post moderation
    Route::get('groups/{group}/pending-posts', [GroupController::class, 'pendingPosts'])->name('groups.pending-posts');
    Route::post('groups/{group}/posts/{post}/approve', [GroupController::class, 'approvePost'])->name('groups.approve-post');
    Route::post('groups/{group}/posts/{post}/reject', [GroupController::class, 'rejectPost'])->name('groups.reject-post');

    // Notification routes
    Route::get('notifications', [\App\Http\Controllers\NotificationController::class, 'index'])->name('notifications.index');
    Route::get('api/notifications', [\App\Http\Controllers\NotificationController::class, 'list'])->name('notifications.list');
    Route::get('api/notifications/unread-count', [\App\Http\Controllers\NotificationController::class, 'unreadCount'])->name('notifications.unread-count');
    Route::post('notifications/{id}/read', [\App\Http\Controllers\NotificationController::class, 'markAsRead'])->name('notifications.mark-as-read');
    Route::post('notifications/read-all', [\App\Http\Controllers\NotificationController::class, 'markAllAsRead'])->name('notifications.mark-all-as-read');
    Route::delete('notifications/{id}', [\App\Http\Controllers\NotificationController::class, 'destroy'])->name('notifications.destroy');

    // Notification preferences routes
    Route::get('notification-preferences', [\App\Http\Controllers\NotificationPreferencesController::class, 'show'])->name('notification-preferences.show');
    Route::get('api/notification-preferences', [\App\Http\Controllers\NotificationPreferencesController::class, 'get'])->name('notification-preferences.get');
    Route::patch('notification-preferences', [\App\Http\Controllers\NotificationPreferencesController::class, 'update'])->name('notification-preferences.update');

    // Scholarship routes
    Route::get('scholarships', [ScholarshipController::class, 'index'])->name('scholarships.index');
    Route::get('scholarships/create', [ScholarshipController::class, 'create'])->name('scholarships.create');
    Route::post('scholarships', [ScholarshipController::class, 'store'])->name('scholarships.store');

    // Backward compatibility: Redirect numeric ID routes to slug-based routes
    Route::get('scholarships/{id}', [ScholarshipController::class, 'redirectToSlug'])
        ->where('id', '[0-9]+')
        ->name('scholarships.redirect');
    Route::get('scholarships/{id}/edit', [ScholarshipController::class, 'redirectToSlugEdit'])
        ->where('id', '[0-9]+');

    // Scholarship comment routes (use numeric ID, not slug)
    Route::get('scholarships/{scholarshipId}/comments', [\App\Http\Controllers\ScholarshipCommentController::class, 'index'])
        ->where('scholarshipId', '[0-9]+')
        ->name('scholarships.comments.index');
    Route::post('scholarships/{scholarshipId}/comments', [\App\Http\Controllers\ScholarshipCommentController::class, 'store'])
        ->where('scholarshipId', '[0-9]+')
        ->name('scholarships.comments.store');

    // Slug-based routes
    Route::get('scholarships/{scholarship:slug}', [ScholarshipController::class, 'show'])->name('scholarships.show');
    Route::get('scholarships/{scholarship:slug}/edit', [ScholarshipController::class, 'edit'])->name('scholarships.edit');
    Route::put('scholarships/{scholarship:slug}', [ScholarshipController::class, 'update'])->name('scholarships.update');
    Route::delete('scholarships/{scholarship:slug}', [ScholarshipController::class, 'destroy'])->name('scholarships.destroy');

    // Chat/Messaging routes
    Route::prefix('messages')->name('chat.')->group(function () {
        // Main chat interface
        Route::get('/', [ChatController::class, 'index'])->name('index');

        // Conversations API routes (must come before the catch-all /{conversation} route)
        Route::get('/conversations', [ChatController::class, 'conversations'])->name('conversations');
        Route::get('/conversations/{conversation}', [ChatController::class, 'show'])->name('show');

        // Start/Create conversations
        Route::post('/conversations/private', [ChatController::class, 'startPrivateConversation'])->name('start-private');
        Route::post('/conversations/group', [ChatController::class, 'createGroup'])->name('create-group');

        // Group management
        Route::put('/conversations/{conversation}', [ChatController::class, 'updateGroup'])->name('update-group');
        Route::delete('/conversations/{conversation}', [ChatController::class, 'deleteGroup'])->name('delete-group');

        // Messages
        Route::get('/conversations/{conversation}/messages', [ChatController::class, 'messages'])->name('messages');
        Route::get('/conversations/{conversation}/media', [ChatController::class, 'conversationMedia'])->name('conversation-media');
        Route::post('/conversations/{conversation}/messages', [ChatController::class, 'sendMessage'])->name('send-message');
        Route::put('/messages/{message}', [ChatController::class, 'updateMessage'])->name('update-message');
        Route::delete('/messages/{message}', [ChatController::class, 'deleteMessage'])->name('delete-message');

        // File uploads
        Route::post('/upload/attachment', [ChatController::class, 'uploadAttachment'])->name('upload-attachment');
        Route::post('/upload/audio', [ChatController::class, 'uploadAudio'])->name('upload-audio');

        // Participants
        Route::post('/conversations/{conversation}/participants', [ChatController::class, 'addParticipants'])->name('add-participants');
        Route::delete('/conversations/{conversation}/participants/{userToRemove}', [ChatController::class, 'removeParticipant'])->name('remove-participant');
        Route::put('/conversations/{conversation}/participants/{targetUser}/role', [ChatController::class, 'updateParticipantRole'])->name('update-role');
        Route::post('/conversations/{conversation}/leave', [ChatController::class, 'leaveGroup'])->name('leave-group');

        // Blocking
        Route::get('/blocked-users', [ChatController::class, 'blockedUsers'])->name('blocked-users');
        Route::post('/block', [ChatController::class, 'blockUser'])->name('block-user');
        Route::post('/unblock', [ChatController::class, 'unblockUser'])->name('unblock-user');

        // Utilities
        Route::post('/conversations/{conversation}/typing', [ChatController::class, 'typing'])->name('typing');
        Route::post('/conversations/{conversation}/read', [ChatController::class, 'markAsRead'])->name('mark-read');
        Route::post('/conversations/{conversation}/mute', [ChatController::class, 'toggleMute'])->name('toggle-mute');
        Route::get('/conversations/{conversation}/search', [ChatController::class, 'searchMessages'])->name('search-messages');
        Route::get('/conversations/{conversation}/messages-until', [ChatController::class, 'messagesUntil'])->name('messages-until');
        Route::get('/users/search', [ChatController::class, 'searchUsers'])->name('search-users');
        Route::post('/users/bulk-match', [ChatController::class, 'bulkMatchUsers'])->name('bulk-match-users');

        // Conversation-specific page (URL-based navigation) - must be LAST as it's a catch-all
        Route::get('/{conversation}', [ChatController::class, 'showPage'])->name('conversation');
    });
});

// Public profile route using username format (must be outside the auth middleware)
// This route needs auth but allows viewing profiles without username confirmation
Route::middleware(['auth', 'verified'])->group(function () {
    // Username-based profile route: /u/username
    Route::get('u/{username}', [ProfileController::class, 'showByUsername'])
        ->name('profile.username')
        ->where('username', '[a-z][a-z0-9._]*');

    // Legacy ID-based profile redirect (redirects to username-based URL)
    Route::get('user/{id}', [ProfileController::class, 'redirectLegacy'])
        ->name('profile.legacy')
        ->where('id', '[0-9]+');
});

// Google OAuth routes
Route::get('auth/google', [App\Http\Controllers\GoogleAuthController::class, 'redirect'])
    ->name('google.redirect');
Route::get('auth/google/callback', [App\Http\Controllers\GoogleAuthController::class, 'callback'])
    ->name('google.callback');

require __DIR__.'/settings.php';
