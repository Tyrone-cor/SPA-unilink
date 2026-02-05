<?php

namespace App\Http\Controllers;

use App\Events\Chat\ConversationUpdated;
use App\Events\Chat\MessageSent;
use App\Events\Chat\MessageUpdated;
use App\Events\Chat\ParticipantsUpdated;
use App\Events\Chat\UserTyping;
use App\Http\Requests\Chat\CreateGroupRequest;
use App\Http\Requests\Chat\SendMessageRequest;
use App\Http\Requests\Chat\UpdateGroupRequest;
use App\Http\Resources\ChatConversationResource;
use App\Http\Resources\ChatMessageResource;
use App\Jobs\DeleteConversationJob;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\ChatMessageAttachment;
use App\Models\ChatParticipant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ChatController extends Controller
{
    /**
     * Display the chat interface
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $conversations = $user->activeChatConversations()
            ->with(['activeParticipants.user', 'latestMessage.user', 'latestMessage.attachments'])
            ->orderByDesc('last_message_at')
            ->get();

        return Inertia::render('messages/index', [
            'conversations' => ChatConversationResource::collection($conversations),
            'selectedConversationId' => null,
        ]);
    }

    /**
     * Display the chat interface with a specific conversation selected
     */
    public function showPage(Request $request, ChatConversation $conversation): Response
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $conversations = $user->activeChatConversations()
            ->with(['activeParticipants.user', 'latestMessage.user', 'latestMessage.attachments'])
            ->orderByDesc('last_message_at')
            ->get();

        // Mark as read
        $participant = $conversation->participants()->where('user_id', $user->id)->first();
        if ($participant) {
            $participant->update(['last_read_at' => now()]);
        }

        return Inertia::render('messages/index', [
            'conversations' => ChatConversationResource::collection($conversations),
            'selectedConversationId' => $conversation->id,
            'selectedConversationUuid' => $conversation->uuid,
        ]);
    }

    /**
     * Get all conversations for the user
     */
    public function conversations(Request $request): JsonResponse
    {
        $user = $request->user();

        $conversations = $user->activeChatConversations()
            ->with(['activeParticipants.user', 'latestMessage.user', 'latestMessage.attachments'])
            ->orderByDesc('last_message_at')
            ->get();

        return response()->json([
            'conversations' => ChatConversationResource::collection($conversations),
        ]);
    }

    /**
     * Get a specific conversation with messages
     */
    public function show(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $conversation->load(['activeParticipants.user', 'latestMessage']);

        // Mark as read
        $participant = $conversation->participants()->where('user_id', $user->id)->first();
        if ($participant) {
            $participant->update(['last_read_at' => now()]);
        }

        return response()->json([
            'conversation' => new ChatConversationResource($conversation),
        ]);
    }

    /**
     * Get messages for a conversation with pagination
     */
    public function messages(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        // Include soft-deleted messages so deleted placeholders are shown
        $messages = $conversation->messages()
            ->withTrashed()
            ->with(['user', 'attachments', 'replyTo.user'])
            ->orderByDesc('created_at')
            ->cursorPaginate(30);

        return response()->json([
            'messages' => ChatMessageResource::collection($messages),
            'next_cursor' => $messages->nextCursor()?->encode(),
            'has_more' => $messages->hasMorePages(),
        ]);
    }

    /**
     * Get all media items (images and GIFs) from a conversation
     */
    public function conversationMedia(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        // Get all image attachments from non-deleted messages
        $imageAttachments = ChatMessageAttachment::query()
            ->whereHas('message', function ($query) use ($conversation) {
                $query->where('conversation_id', $conversation->id)
                    ->whereNull('deleted_at');
            })
            ->where('file_type', 'image')
            ->orderByDesc('created_at')
            ->get();

        // Get all messages with GIF content (Tenor GIFs in markdown)
        $gifMessages = $conversation->messages()
            ->whereNotNull('content')
            ->where('content', 'like', '%tenor.com%')
            ->orderByDesc('created_at')
            ->get();

        // Extract GIF URLs from message content
        $gifs = [];
        foreach ($gifMessages as $message) {
            if (preg_match('/!?\[.*?\]\((https:\/\/media\.tenor\.com\/[^)]+)\)/', $message->content, $matches)) {
                $gifs[] = [
                    'id' => $message->id,
                    'url' => $matches[1],
                    'type' => 'gif',
                    'created_at' => $message->created_at,
                ];
            }
        }

        // Combine and format the results
        $mediaItems = collect();

        // Add image attachments (filter out those with null URLs)
        foreach ($imageAttachments as $attachment) {
            if ($attachment->url === null) {
                continue;
            }

            $mediaItems->push([
                'id' => $attachment->id,
                'url' => $attachment->url,
                'type' => 'image',
                'original_filename' => $attachment->original_filename,
                'created_at' => $attachment->created_at,
                'attachment' => [
                    'id' => $attachment->id,
                    'url' => $attachment->url,
                    'file_type' => $attachment->file_type,
                    'original_filename' => $attachment->original_filename,
                    'file_size' => $attachment->file_size,
                ],
            ]);
        }

        // Add GIFs
        foreach ($gifs as $gif) {
            $mediaItems->push($gif);
        }

        // Sort by created_at descending
        $mediaItems = $mediaItems->sortByDesc('created_at')->values();

        return response()->json([
            'media' => $mediaItems,
            'count' => $mediaItems->count(),
        ]);
    }

    /**
     * Start or get existing private conversation
     */
    public function startPrivateConversation(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
        ]);

        $user = $request->user();
        $otherUserId = $request->input('user_id');

        if ($user->id === $otherUserId) {
            return response()->json(['error' => 'Cannot start conversation with yourself'], 422);
        }

        // Check if user is blocked
        if ($user->hasBlocked(User::find($otherUserId)) || $user->isBlockedBy(User::find($otherUserId))) {
            return response()->json(['error' => 'Cannot message this user'], 403);
        }

        // Check for existing private conversation
        $existingConversation = ChatConversation::query()
            ->where('type', 'private')
            ->whereHas('participants', function ($query) use ($user) {
                $query->where('user_id', $user->id)->whereNull('left_at');
            })
            ->whereHas('participants', function ($query) use ($otherUserId) {
                $query->where('user_id', $otherUserId)->whereNull('left_at');
            })
            ->first();

        if ($existingConversation) {
            $existingConversation->load(['activeParticipants.user', 'latestMessage']);

            return response()->json([
                'conversation' => new ChatConversationResource($existingConversation),
                'is_new' => false,
            ]);
        }

        // Create new private conversation
        $conversation = DB::transaction(function () use ($user, $otherUserId) {
            $conversation = ChatConversation::create([
                'type' => 'private',
                'created_by' => $user->id,
            ]);

            ChatParticipant::create([
                'conversation_id' => $conversation->id,
                'user_id' => $user->id,
                'role' => 'member',
                'joined_at' => now(),
            ]);

            ChatParticipant::create([
                'conversation_id' => $conversation->id,
                'user_id' => $otherUserId,
                'role' => 'member',
                'joined_at' => now(),
            ]);

            return $conversation;
        });

        $conversation->load(['activeParticipants.user', 'latestMessage']);

        return response()->json([
            'conversation' => new ChatConversationResource($conversation),
            'is_new' => true,
        ]);
    }

    /**
     * Create a group conversation
     */
    public function createGroup(CreateGroupRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        $conversation = DB::transaction(function () use ($user, $validated) {
            $avatarPath = null;
            if (isset($validated['avatar'])) {
                $avatarPath = $validated['avatar']->store('chat/avatars', 'public');
            }

            $conversation = ChatConversation::create([
                'type' => 'group',
                'name' => $validated['name'],
                'description' => $validated['description'] ?? null,
                'avatar' => $avatarPath,
                'created_by' => $user->id,
            ]);

            // Add creator as owner
            ChatParticipant::create([
                'conversation_id' => $conversation->id,
                'user_id' => $user->id,
                'role' => 'owner',
                'joined_at' => now(),
            ]);

            // Add members
            foreach ($validated['members'] as $memberId) {
                if ($memberId !== $user->id) {
                    ChatParticipant::create([
                        'conversation_id' => $conversation->id,
                        'user_id' => $memberId,
                        'role' => 'member',
                        'joined_at' => now(),
                    ]);
                }
            }

            // Create system message
            ChatMessage::create([
                'conversation_id' => $conversation->id,
                'user_id' => $user->id,
                'content' => $user->name.' created the group "'.$validated['name'].'"',
                'type' => 'system',
            ]);

            return $conversation;
        });

        $conversation->load(['activeParticipants.user', 'latestMessage']);

        return response()->json([
            'conversation' => new ChatConversationResource($conversation),
        ], 201);
    }

    /**
     * Update a group conversation
     */
    public function updateGroup(UpdateGroupRequest $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->isGroup()) {
            return response()->json(['error' => 'Not a group conversation'], 422);
        }

        if (! $conversation->isAdmin($user->id)) {
            abort(403, 'Only admins can update the group');
        }

        $validated = $request->validated();
        $changes = [];
        $changedFields = [];

        if (isset($validated['avatar'])) {
            // Delete old avatar
            if ($conversation->avatar) {
                Storage::disk('public')->delete($conversation->avatar);
            }
            $validated['avatar'] = $validated['avatar']->store('chat/avatars', 'public');
            $changes[] = 'group photo';
            $changedFields[] = 'avatar';
        }

        if (isset($validated['name']) && $validated['name'] !== $conversation->name) {
            $changes[] = 'group name';
            $changedFields[] = 'name';
        }

        if (isset($validated['description']) && $validated['description'] !== $conversation->description) {
            $changes[] = 'group description';
            $changedFields[] = 'description';
        }

        $conversation->update($validated);
        $conversation->load(['activeParticipants.user', 'latestMessage']);

        // Create system message if there were changes
        $systemMessage = null;
        if (count($changes) > 0) {
            $changesText = implode(' and ', $changes);
            $systemMessage = ChatMessage::create([
                'conversation_id' => $conversation->id,
                'user_id' => $user->id,
                'content' => $user->name.' updated the '.$changesText,
                'type' => 'system',
                'metadata' => [
                    'action' => 'group_updated',
                    'actor_id' => $user->id,
                    'actor_name' => $user->name,
                    'fields' => $changedFields,
                    'field' => $changedFields[0] ?? null, // Primary field for simple lookups
                ],
            ]);
            $systemMessage->load(['user', 'attachments', 'replyTo.user']);

            // Broadcast to all participants including sender
            broadcast(new MessageSent($systemMessage));
        }

        broadcast(new ConversationUpdated($conversation, 'updated'))->toOthers();

        return response()->json([
            'conversation' => new ChatConversationResource($conversation),
            'system_message' => $systemMessage ? new ChatMessageResource($systemMessage) : null,
        ]);
    }

    /**
     * Delete a group (background job)
     */
    public function deleteGroup(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->isGroup()) {
            return response()->json(['error' => 'Not a group conversation'], 422);
        }

        if (! $conversation->isOwner($user->id)) {
            abort(403, 'Only the owner can delete the group');
        }

        // Dispatch background job
        DeleteConversationJob::dispatch($conversation->id, $user->id);

        return response()->json([
            'message' => 'Group deletion has been scheduled',
        ]);
    }

    /**
     * Send a message
     */
    public function sendMessage(SendMessageRequest $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $validated = $request->validated();

        $message = DB::transaction(function () use ($user, $conversation, $validated, $request) {
            // Build metadata for shared posts
            $metadata = null;
            if (isset($validated['shared_post_id'])) {
                $post = \App\Models\Post::with(['user:id,name,username,avatar', 'organization:id,name,logo'])->find($validated['shared_post_id']);
                if ($post) {
                    $metadata = [
                        'shared_post' => [
                            'id' => $post->id,
                            'title' => $post->title,
                            'content' => $post->content,
                            'url' => url("/posts/{$post->id}"),
                            'author' => $post->user ? [
                                'name' => $post->user->name,
                                'avatar' => $post->user->avatar ? \Illuminate\Support\Facades\Storage::disk('public')->url($post->user->avatar) : null,
                            ] : null,
                            'organization' => $post->organization ? [
                                'name' => $post->organization->name,
                                'logo' => $post->organization->logo ? \Illuminate\Support\Facades\Storage::disk('public')->url($post->organization->logo) : null,
                            ] : null,
                            'images' => $post->images ? collect($post->images)->map(fn ($img) => \Illuminate\Support\Facades\Storage::disk('public')->url($img))->all() : [],
                        ],
                    ];
                }
            }

            $message = ChatMessage::create([
                'conversation_id' => $conversation->id,
                'user_id' => $user->id,
                'content' => $validated['content'] ?? null,
                'type' => $validated['type'] ?? 'text',
                'reply_to_id' => $validated['reply_to_id'] ?? null,
                'metadata' => $metadata,
            ]);

            // Handle attachments
            if ($request->hasFile('attachments')) {
                foreach ($request->file('attachments') as $file) {
                    $this->storeAttachment($message, $file);
                }
            }

            $conversation->update(['last_message_at' => now()]);

            return $message;
        });

        $message->load(['user', 'attachments', 'replyTo.user']);

        // Broadcast the new message to other participants in the conversation
        // Note: We don't broadcast ConversationUpdated here because:
        // 1. MessageSent already contains the message data
        // 2. Frontend updates the sidebar optimistically and via MessageSent event
        // 3. ConversationUpdated is expensive (builds data for all participants)
        broadcast(new MessageSent($message))->toOthers();

        return response()->json([
            'message' => new ChatMessageResource($message),
        ], 201);
    }

    /**
     * Update a message
     */
    public function updateMessage(Request $request, ChatMessage $message): JsonResponse
    {
        $user = $request->user();

        if (! $message->isOwnedBy($user->id)) {
            abort(403, 'You can only edit your own messages');
        }

        if ($message->isSystemMessage()) {
            return response()->json(['error' => 'Cannot edit system messages'], 422);
        }

        $request->validate([
            'content' => 'required|string|max:5000',
        ]);

        $message->update([
            'content' => $request->input('content'),
            'is_edited' => true,
            'edited_at' => now(),
        ]);

        $message->load(['user', 'attachments', 'replyTo.user']);

        broadcast(new MessageUpdated($message))->toOthers();

        return response()->json([
            'message' => new ChatMessageResource($message),
        ]);
    }

    /**
     * Delete a message (soft delete - keeps placeholder visible)
     */
    public function deleteMessage(Request $request, ChatMessage $message): JsonResponse
    {
        $user = $request->user();

        if (! $message->isOwnedBy($user->id)) {
            abort(403, 'You can only delete your own messages');
        }

        $conversationId = $message->conversation_id;
        $conversation = $message->conversation;

        // Delete attachments from storage
        foreach ($message->attachments as $attachment) {
            Storage::disk('public')->delete($attachment->file_path);
            if ($attachment->thumbnail_path) {
                Storage::disk('public')->delete($attachment->thumbnail_path);
            }
            $attachment->delete();
        }

        // Soft delete the message (sets deleted_at)
        $message->delete();

        // Reload the message with deleted_at for broadcast
        $deletedMessage = ChatMessage::withTrashed()->with(['user'])->find($message->id);

        // Broadcast the updated message with deleted_at so clients can show placeholder
        broadcast(new MessageUpdated($deletedMessage))->toOthers();

        // Update the conversation to reflect the latest message
        $conversation->load(['activeParticipants.user', 'latestMessage']);
        broadcast(new ConversationUpdated($conversation, 'message_deleted'))->toOthers();

        return response()->json([
            'message' => 'Message deleted',
            'deleted_message' => new ChatMessageResource($deletedMessage),
        ]);
    }

    /**
     * Upload attachments for a message
     */
    public function uploadAttachment(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|max:102400', // 100MB max
        ]);

        $file = $request->file('file');
        $mimeType = $file->getMimeType();
        $originalFilename = $file->getClientOriginalName();
        $fileType = $this->getFileType($mimeType, $originalFilename);

        $filename = Str::uuid().'.'.$file->getClientOriginalExtension();
        $path = $file->storeAs('chat/attachments/'.date('Y/m'), $filename, 'public');

        return response()->json([
            'path' => $path,
            'filename' => $filename,
            'original_filename' => $file->getClientOriginalName(),
            'file_size' => $file->getSize(),
            'mime_type' => $mimeType,
            'file_type' => $fileType,
            'url' => Storage::url($path),
        ]);
    }

    /**
     * Record audio message
     */
    public function uploadAudio(Request $request): JsonResponse
    {
        $request->validate([
            'audio' => 'required|file|mimes:webm,mp3,wav,ogg|max:51200', // 50MB max
            'duration' => 'nullable|integer',
        ]);

        $file = $request->file('audio');
        $filename = Str::uuid().'.'.$file->getClientOriginalExtension();
        $path = $file->storeAs('chat/audio/'.date('Y/m'), $filename, 'public');

        return response()->json([
            'path' => $path,
            'filename' => $filename,
            'original_filename' => $file->getClientOriginalName(),
            'file_size' => $file->getSize(),
            'mime_type' => $file->getMimeType(),
            'file_type' => 'audio',
            'duration' => $request->input('duration'),
            'url' => Storage::url($path),
        ]);
    }

    /**
     * Add participants to a group
     */
    public function addParticipants(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->isGroup()) {
            return response()->json(['error' => 'Not a group conversation'], 422);
        }

        if (! $conversation->isAdmin($user->id)) {
            abort(403, 'Only admins can add participants');
        }

        $request->validate([
            'user_ids' => 'required|array|min:1',
            'user_ids.*' => 'exists:users,id',
        ]);

        $addedUsers = [];

        foreach ($request->input('user_ids') as $userId) {
            // Check if already a participant
            $existing = $conversation->participants()
                ->where('user_id', $userId)
                ->first();

            if ($existing && $existing->left_at) {
                // Rejoin
                $existing->update(['left_at' => null, 'joined_at' => now()]);
                $addedUsers[] = $userId;
            } elseif (! $existing) {
                ChatParticipant::create([
                    'conversation_id' => $conversation->id,
                    'user_id' => $userId,
                    'role' => 'member',
                    'joined_at' => now(),
                ]);
                $addedUsers[] = $userId;
            }
        }

        $systemMessage = null;
        if (count($addedUsers) > 0) {
            $addedUserNames = User::whereIn('id', $addedUsers)->pluck('name')->toArray();
            $addedUserNamesString = implode(', ', $addedUserNames);

            // Create system message with metadata for personalization
            $systemMessage = ChatMessage::create([
                'conversation_id' => $conversation->id,
                'user_id' => $user->id,
                'content' => $user->name.' added '.$addedUserNamesString.' to the group',
                'type' => 'system',
                'metadata' => [
                    'action' => 'added_to_group',
                    'added_by_id' => $user->id,
                    'added_by_name' => $user->name,
                    'added_user_ids' => $addedUsers,
                    'added_user_names' => $addedUserNames,
                ],
            ]);
            $systemMessage->load(['user', 'attachments', 'replyTo.user']);

            $conversation->load(['activeParticipants.user', 'latestMessage']);

            // Broadcast to all participants including sender
            broadcast(new MessageSent($systemMessage));
            broadcast(new ParticipantsUpdated($conversation, 'participants_added'));
            broadcast(new ConversationUpdated($conversation, 'participants_added'))->toOthers();
        }

        return response()->json([
            'conversation' => new ChatConversationResource($conversation),
            'added_count' => count($addedUsers),
            'system_message' => $systemMessage ? new ChatMessageResource($systemMessage) : null,
        ]);
    }

    /**
     * Remove a participant from a group
     */
    public function removeParticipant(Request $request, ChatConversation $conversation, User $userToRemove): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->isGroup()) {
            return response()->json(['error' => 'Not a group conversation'], 422);
        }

        if (! $conversation->isAdmin($user->id) && $user->id !== $userToRemove->id) {
            abort(403, 'Only admins can remove other participants');
        }

        $participant = $conversation->participants()
            ->where('user_id', $userToRemove->id)
            ->whereNull('left_at')
            ->first();

        if (! $participant) {
            return response()->json(['error' => 'User is not a participant'], 422);
        }

        // Can't remove the owner unless it's themselves leaving
        if ($participant->isOwner() && $user->id !== $userToRemove->id) {
            return response()->json(['error' => 'Cannot remove the group owner'], 422);
        }

        $participant->update(['left_at' => now()]);

        // Create system message with metadata for personalization
        $systemMessage = ChatMessage::create([
            'conversation_id' => $conversation->id,
            'user_id' => $user->id,
            'content' => $user->name.' removed '.$userToRemove->name.' from the group',
            'type' => 'system',
            'metadata' => [
                'action' => 'removed_from_group',
                'actor_id' => $user->id,
                'actor_name' => $user->name,
                'removed_user_id' => $userToRemove->id,
                'removed_user_name' => $userToRemove->name,
            ],
        ]);
        $systemMessage->load(['user', 'attachments', 'replyTo.user']);

        $conversation->load(['activeParticipants.user', 'latestMessage']);

        // Broadcast to all participants
        broadcast(new MessageSent($systemMessage));
        broadcast(new ParticipantsUpdated($conversation, 'participant_removed'));
        broadcast(new ConversationUpdated($conversation, 'participant_removed'))->toOthers();

        return response()->json([
            'conversation' => new ChatConversationResource($conversation),
            'system_message' => new ChatMessageResource($systemMessage),
        ]);
    }

    /**
     * Update participant role (grant/revoke admin)
     */
    public function updateParticipantRole(Request $request, ChatConversation $conversation, User $targetUser): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->isGroup()) {
            return response()->json(['error' => 'Not a group conversation'], 422);
        }

        if (! $conversation->isOwner($user->id)) {
            abort(403, 'Only the owner can change roles');
        }

        $request->validate([
            'role' => 'required|in:member,admin',
        ]);

        $participant = $conversation->participants()
            ->where('user_id', $targetUser->id)
            ->whereNull('left_at')
            ->first();

        if (! $participant) {
            return response()->json(['error' => 'User is not a participant'], 422);
        }

        if ($participant->isOwner()) {
            return response()->json(['error' => 'Cannot change owner role'], 422);
        }

        $oldRole = $participant->role;
        $newRole = $request->input('role');

        $systemMessage = null;
        if ($oldRole !== $newRole) {
            $participant->update(['role' => $newRole]);

            $action = $newRole === 'admin' ? 'made '.$targetUser->name.' an admin' : 'removed '.$targetUser->name.' as admin';
            $systemMessage = ChatMessage::create([
                'conversation_id' => $conversation->id,
                'user_id' => $user->id,
                'content' => $user->name.' '.$action,
                'type' => 'system',
                'metadata' => [
                    'action' => $newRole === 'admin' ? 'made_admin' : 'removed_admin',
                    'actor_id' => $user->id,
                    'actor_name' => $user->name,
                    'target_user_id' => $targetUser->id,
                    'target_user_name' => $targetUser->name,
                    'new_role' => $newRole,
                ],
            ]);
            $systemMessage->load(['user', 'attachments', 'replyTo.user']);

            $conversation->load(['activeParticipants.user', 'latestMessage']);

            // Broadcast to all participants
            broadcast(new MessageSent($systemMessage));
            broadcast(new ParticipantsUpdated($conversation, 'role_changed'));
            broadcast(new ConversationUpdated($conversation, 'role_changed'))->toOthers();
        }

        return response()->json([
            'conversation' => new ChatConversationResource($conversation),
            'system_message' => $systemMessage ? new ChatMessageResource($systemMessage) : null,
        ]);
    }

    /**
     * Block a user
     */
    public function blockUser(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'reason' => 'nullable|string|max:500',
        ]);

        $user = $request->user();
        $userToBlock = User::find($request->input('user_id'));

        if ($user->hasBlocked($userToBlock)) {
            return response()->json(['error' => 'User is already blocked'], 422);
        }

        $user->block($userToBlock, $request->input('reason'));

        return response()->json([
            'message' => 'User blocked successfully',
        ]);
    }

    /**
     * Unblock a user
     */
    public function unblockUser(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
        ]);

        $user = $request->user();
        $userToUnblock = User::find($request->input('user_id'));

        if (! $user->hasBlocked($userToUnblock)) {
            return response()->json(['error' => 'User is not blocked'], 422);
        }

        $user->unblock($userToUnblock);

        return response()->json([
            'message' => 'User unblocked successfully',
        ]);
    }

    /**
     * Get blocked users
     */
    public function blockedUsers(Request $request): JsonResponse
    {
        $user = $request->user();

        $blockedUsers = $user->blockedUsers()
            ->with('blockedUser:id,name,avatar,username')
            ->get()
            ->map(fn ($blocked) => [
                'id' => $blocked->id,
                'user' => [
                    'id' => $blocked->blockedUser->id,
                    'name' => $blocked->blockedUser->name,
                    'avatar' => $blocked->blockedUser->avatar,
                    'username' => $blocked->blockedUser->username,
                ],
                'reason' => $blocked->reason,
                'blocked_at' => $blocked->created_at->toISOString(),
            ]);

        return response()->json([
            'blocked_users' => $blockedUsers,
        ]);
    }

    /**
     * Send typing indicator
     */
    public function typing(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $isTyping = $request->boolean('is_typing', true);

        broadcast(new UserTyping($conversation->id, $user, $isTyping))->toOthers();

        return response()->json(['status' => 'ok']);
    }

    /**
     * Mark conversation as read
     */
    public function markAsRead(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $participant = $conversation->participants()->where('user_id', $user->id)->first();
        if ($participant) {
            $participant->update(['last_read_at' => now()]);
        }

        return response()->json(['status' => 'ok']);
    }

    /**
     * Toggle mute for a conversation
     */
    public function toggleMute(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $request->validate([
            'muted' => 'required|boolean',
            'duration' => 'nullable|integer|min:1', // Duration in hours, null means forever
        ]);

        $participant = $conversation->participants()->where('user_id', $user->id)->first();
        if ($participant) {
            $isMuted = $request->boolean('muted');
            $duration = $request->input('duration');

            $participant->update([
                'muted_until' => $isMuted
                    ? ($duration ? now()->addHours($duration) : now()->addYears(10)) // 10 years = "forever"
                    : null,
                'notifications_enabled' => ! $isMuted,
            ]);
        }

        $conversation->load(['activeParticipants.user', 'latestMessage']);

        return response()->json([
            'conversation' => new ChatConversationResource($conversation),
            'is_muted' => $participant?->isMuted() ?? false,
        ]);
    }

    /**
     * Search messages within a conversation
     */
    public function searchMessages(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $request->validate([
            'q' => 'required|string|min:1|max:255',
        ]);

        $query = $request->input('q');

        $messages = $conversation->messages()
            ->with(['user', 'attachments', 'replyTo.user'])
            ->where('content', 'like', "%{$query}%")
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        return response()->json([
            'messages' => ChatMessageResource::collection($messages),
            'total' => $messages->count(),
        ]);
    }

    /**
     * Load messages until a specific message ID is included
     * Used for navigating to search results that are in older messages
     */
    public function messagesUntil(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $request->validate([
            'message_id' => 'required|integer|exists:chat_messages,id',
        ]);

        $targetMessageId = $request->input('message_id');

        // Get the target message to find its created_at timestamp
        $targetMessage = $conversation->messages()
            ->withTrashed()
            ->where('id', $targetMessageId)
            ->first();

        if (! $targetMessage) {
            return response()->json(['error' => 'Message not found in this conversation'], 404);
        }

        // Load all messages from newest to the target message (inclusive)
        // We order by created_at DESC, so we get messages WHERE created_at >= target's created_at
        $messages = $conversation->messages()
            ->withTrashed()
            ->with(['user', 'attachments', 'replyTo.user'])
            ->where('created_at', '>=', $targetMessage->created_at)
            ->orderByDesc('created_at')
            ->get();

        // Check if there are more messages older than the target
        $hasMore = $conversation->messages()
            ->withTrashed()
            ->where('created_at', '<', $targetMessage->created_at)
            ->exists();

        return response()->json([
            'messages' => ChatMessageResource::collection($messages),
            'has_more' => $hasMore,
            'target_message_id' => $targetMessageId,
        ]);
    }

    /**
     * Leave a group conversation
     */
    public function leaveGroup(Request $request, ChatConversation $conversation): JsonResponse
    {
        $user = $request->user();

        if (! $conversation->isGroup()) {
            return response()->json(['error' => 'Not a group conversation'], 422);
        }

        if (! $conversation->hasUser($user->id)) {
            abort(403, 'You are not a participant in this conversation');
        }

        $participant = $conversation->participants()
            ->where('user_id', $user->id)
            ->whereNull('left_at')
            ->first();

        if (! $participant) {
            return response()->json(['error' => 'You are not an active participant'], 422);
        }

        // Owner cannot leave - must transfer ownership or delete the group
        if ($participant->isOwner()) {
            return response()->json(['error' => 'Group owner cannot leave. Transfer ownership or delete the group instead.'], 422);
        }

        // Mark as left
        $participant->update(['left_at' => now()]);

        // Create system message
        $systemMessage = ChatMessage::create([
            'conversation_id' => $conversation->id,
            'user_id' => $user->id,
            'content' => $user->name.' left the group',
            'type' => 'system',
            'metadata' => [
                'action' => 'left_group',
                'actor_id' => $user->id,
                'actor_name' => $user->name,
            ],
        ]);
        $systemMessage->load(['user', 'attachments', 'replyTo.user']);

        $conversation->load(['activeParticipants.user', 'latestMessage']);

        // Broadcast to all remaining participants (the leaving user won't receive since they're no longer in the channel)
        broadcast(new MessageSent($systemMessage));
        broadcast(new ParticipantsUpdated($conversation, 'participant_left'));
        broadcast(new ConversationUpdated($conversation, 'participant_left'));

        return response()->json([
            'message' => 'You have left the group',
            'system_message' => new ChatMessageResource($systemMessage),
        ]);
    }

    /**
     * Search users to start conversation
     */
    public function searchUsers(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = $request->input('q', '');

        if (strlen($query) < 2) {
            return response()->json(['users' => []]);
        }

        $blockedIds = $user->blockedUsers()->pluck('blocked_user_id');
        $blockedByIds = $user->blockedBy()->pluck('user_id');

        $users = User::query()
            ->where('id', '!=', $user->id)
            ->whereNotIn('id', $blockedIds)
            ->whereNotIn('id', $blockedByIds)
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                    ->orWhere('username', 'like', "%{$query}%")
                    ->orWhere('email', 'like', "%{$query}%");
            })
            ->select(['id', 'name', 'username', 'avatar', 'email'])
            ->limit(20)
            ->get()
            ->map(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'avatar' => $user->avatar,
                    'avatar_url' => $user->avatar ? Storage::disk('public')->url($user->avatar) : null,
                    'email' => $user->email,
                ];
            });

        return response()->json([
            'users' => $users,
        ]);
    }

    /**
     * Bulk match users by names or institutional email addresses
     *
     * This endpoint receives a list of names or emails (one per line or comma-separated)
     * and returns matched users. Only users with complete profiles are eligible.
     */
    public function bulkMatchUsers(Request $request): JsonResponse
    {
        $request->validate([
            'input' => 'required|string|max:10000',
        ]);

        $user = $request->user();
        $input = $request->input('input', '');

        // Parse input - split by newlines or commas
        $entries = preg_split('/[\r\n,]+/', $input);
        $entries = array_map('trim', $entries);
        $entries = array_filter($entries, fn ($entry) => ! empty($entry));
        $entries = array_unique($entries);

        if (empty($entries)) {
            return response()->json([
                'matched' => [],
                'not_found' => [],
                'incomplete_profile' => [],
            ]);
        }

        $blockedIds = $user->blockedUsers()->pluck('blocked_user_id');
        $blockedByIds = $user->blockedBy()->pluck('user_id');

        $matched = [];
        $notFound = [];
        $incompleteProfile = [];

        foreach ($entries as $entry) {
            $entry = trim($entry);

            // Check if entry looks like an email
            $isEmail = filter_var($entry, FILTER_VALIDATE_EMAIL);

            $query = User::query()
                ->where('id', '!=', $user->id)
                ->whereNotIn('id', $blockedIds)
                ->whereNotIn('id', $blockedByIds);

            if ($isEmail) {
                // Exact match for email (case-insensitive)
                $query->whereRaw('LOWER(email) = ?', [strtolower($entry)]);
            } else {
                // Full name match (case-insensitive)
                $query->whereRaw('LOWER(name) = ?', [strtolower($entry)]);
            }

            $foundUser = $query->first();

            if (! $foundUser) {
                $notFound[] = $entry;

                continue;
            }

            // Check if user has complete profile
            if (! $foundUser->isProfileComplete()) {
                $incompleteProfile[] = [
                    'entry' => $entry,
                    'user' => [
                        'id' => $foundUser->id,
                        'name' => $foundUser->name,
                        'email' => $foundUser->email,
                        'username' => $foundUser->username,
                        'avatar' => $foundUser->avatar,
                        'avatar_url' => $foundUser->avatar ? Storage::disk('public')->url($foundUser->avatar) : null,
                    ],
                    'missing_fields' => $foundUser->getMissingProfileFields(),
                ];

                continue;
            }

            // Check if user is already in matched list
            $alreadyMatched = collect($matched)->contains('id', $foundUser->id);
            if ($alreadyMatched) {
                continue;
            }

            $matched[] = [
                'id' => $foundUser->id,
                'name' => $foundUser->name,
                'email' => $foundUser->email,
                'username' => $foundUser->username,
                'avatar' => $foundUser->avatar,
                'avatar_url' => $foundUser->avatar ? Storage::disk('public')->url($foundUser->avatar) : null,
                'matched_by' => $entry,
            ];
        }

        return response()->json([
            'matched' => $matched,
            'not_found' => $notFound,
            'incomplete_profile' => $incompleteProfile,
        ]);
    }

    /**
     * Store an attachment for a message
     */
    private function storeAttachment(ChatMessage $message, $file): ChatMessageAttachment
    {
        $mimeType = $file->getMimeType();
        $originalFilename = $file->getClientOriginalName();
        $fileType = $this->getFileType($mimeType, $originalFilename);

        $filename = Str::uuid().'.'.$file->getClientOriginalExtension();
        $path = $file->storeAs('chat/attachments/'.date('Y/m'), $filename, 'public');

        $dimensions = null;
        if ($fileType === 'image') {
            $imageInfo = getimagesize($file->getRealPath());
            if ($imageInfo) {
                $dimensions = ['width' => $imageInfo[0], 'height' => $imageInfo[1]];
            }
        }

        return ChatMessageAttachment::create([
            'message_id' => $message->id,
            'filename' => $filename,
            'original_filename' => $file->getClientOriginalName(),
            'file_path' => $path,
            'file_size' => $file->getSize(),
            'mime_type' => $mimeType,
            'file_type' => $fileType,
            'dimensions' => $dimensions,
        ]);
    }

    /**
     * Determine file type from MIME type
     */
    private function getFileType(string $mimeType, ?string $originalFilename = null): string
    {
        if (str_starts_with($mimeType, 'image/')) {
            return 'image';
        }

        // Handle audio MIME types
        if (str_starts_with($mimeType, 'audio/')) {
            return 'audio';
        }

        // Handle video/webm - check if it's actually an audio recording
        // MediaRecorder in browsers often records audio-only as video/webm
        if ($mimeType === 'video/webm' && $originalFilename !== null) {
            // If the filename starts with 'audio_' it was recorded as a voice message
            if (str_starts_with($originalFilename, 'audio_')) {
                return 'audio';
            }
        }

        if (str_starts_with($mimeType, 'video/')) {
            return 'video';
        }

        return 'document';
    }
}
