<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CleanDuplicateNotifications extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:clean-duplicate-notifications {--dry-run : Show what would be deleted without actually deleting}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Remove duplicate notifications from the database, keeping the oldest one in each group';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $dryRun = $this->option('dry-run');

        if ($dryRun) {
            $this->info('DRY RUN - No notifications will be deleted');
        }

        // Find all notifications and group by type + unique key
        $notifications = DB::table('notifications')
            ->orderBy('created_at', 'asc')
            ->get();

        $groups = [];
        foreach ($notifications as $notification) {
            $data = json_decode($notification->data, true);

            // Build a unique key based on notification type and identifying data
            $key = $notification->type.'-'.$notification->notifiable_id.'-';

            // Add specific identifiers based on notification type
            if (isset($data['reaction_id'])) {
                $key .= 'reaction:'.$data['reaction_id'];
            } elseif (isset($data['message_id'])) {
                $key .= 'message:'.$data['message_id'];
            } elseif (isset($data['comment_id'])) {
                $key .= 'comment:'.$data['comment_id'];
            } elseif (isset($data['reply_id'])) {
                $key .= 'reply:'.$data['reply_id'];
            } elseif (isset($data['share_id'])) {
                $key .= 'share:'.$data['share_id'];
            } else {
                // For notifications without a unique key, use the created_at timestamp (30 second window)
                $createdAt = strtotime($notification->created_at);
                $window = floor($createdAt / 30);
                $key .= 'window:'.$window;
            }

            if (! isset($groups[$key])) {
                $groups[$key] = [];
            }
            $groups[$key][] = $notification->id;
        }

        // Find groups with duplicates and collect IDs to delete
        $idsToDelete = [];
        $duplicateGroups = 0;

        foreach ($groups as $key => $ids) {
            if (count($ids) > 1) {
                $duplicateGroups++;
                // Keep the first (oldest), delete the rest
                $toDelete = array_slice($ids, 1);
                $idsToDelete = array_merge($idsToDelete, $toDelete);
            }
        }

        if (empty($idsToDelete)) {
            $this->info('No duplicate notifications found.');

            return Command::SUCCESS;
        }

        $this->warn("Found {$duplicateGroups} duplicate groups with ".count($idsToDelete).' notifications to delete.');

        if ($dryRun) {
            $this->info('Run without --dry-run to delete these notifications.');

            return Command::SUCCESS;
        }

        // Delete duplicates
        $deleted = DB::table('notifications')
            ->whereIn('id', $idsToDelete)
            ->delete();

        $this->info("Deleted {$deleted} duplicate notifications.");

        return Command::SUCCESS;
    }
}
