<?php

namespace App\Jobs;

use App\Events\Chat\ConversationDeleted;
use App\Models\ChatConversation;
use App\Models\ChatMessage;
use App\Models\ChatMessageAttachment;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class DeleteConversationJob implements ShouldQueue
{
    use Queueable;

    /**
     * The number of times the job may be attempted.
     */
    public int $tries = 3;

    /**
     * The number of seconds the job can run before timing out.
     */
    public int $timeout = 300;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public int $conversationId,
        public int $deletedByUserId
    ) {}

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        $conversation = ChatConversation::withTrashed()->find($this->conversationId);

        if (! $conversation) {
            Log::warning("DeleteConversationJob: Conversation {$this->conversationId} not found");

            return;
        }

        // Store participant IDs before deletion for WebSocket notification
        $participantIds = $conversation->participants()->pluck('user_id')->toArray();
        $conversationName = $conversation->name ?? 'Conversation';

        // Delete all attachments from storage
        $messageIds = $conversation->messages()->pluck('id');
        $attachments = ChatMessageAttachment::whereIn('message_id', $messageIds)->get();

        foreach ($attachments as $attachment) {
            try {
                Storage::disk('public')->delete($attachment->file_path);
                if ($attachment->thumbnail_path) {
                    Storage::disk('public')->delete($attachment->thumbnail_path);
                }
            } catch (\Exception $e) {
                Log::warning("Failed to delete attachment file: {$attachment->file_path}", [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        // Delete conversation avatar if exists
        if ($conversation->avatar) {
            try {
                Storage::disk('public')->delete($conversation->avatar);
            } catch (\Exception $e) {
                Log::warning("Failed to delete conversation avatar: {$conversation->avatar}", [
                    'error' => $e->getMessage(),
                ]);
            }
        }

        // Delete all attachments from database
        ChatMessageAttachment::whereIn('message_id', $messageIds)->delete();

        // Delete all messages (force delete to bypass soft deletes)
        ChatMessage::where('conversation_id', $this->conversationId)->forceDelete();

        // Delete all participants
        $conversation->participants()->delete();

        // Force delete the conversation
        $conversation->forceDelete();

        // Broadcast deletion to all participants
        broadcast(new ConversationDeleted(
            $this->conversationId,
            $participantIds,
            $this->deletedByUserId,
            $conversationName
        ));

        Log::info("DeleteConversationJob: Successfully deleted conversation {$this->conversationId}", [
            'participant_count' => count($participantIds),
            'message_count' => $messageIds->count(),
            'attachment_count' => $attachments->count(),
        ]);
    }

    /**
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        Log::error("DeleteConversationJob failed for conversation {$this->conversationId}", [
            'error' => $exception->getMessage(),
            'trace' => $exception->getTraceAsString(),
        ]);
    }
}
