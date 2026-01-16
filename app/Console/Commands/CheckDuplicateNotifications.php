<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CheckDuplicateNotifications extends Command
{
    protected $signature = 'app:check-duplicate-notifications';

    protected $description = 'Check for duplicate notifications in the database';

    public function handle()
    {
        $notifications = DB::table('notifications')
            ->orderByDesc('created_at')
            ->take(20)
            ->get(['id', 'type', 'data', 'created_at']);

        $this->info('Recent notifications:');
        $this->newLine();

        foreach ($notifications as $n) {
            $data = json_decode($n->data);
            $uniqueKey = $data->reaction_id ?? $data->message_id ?? $data->comment_id ?? $data->reply_id ?? 'none';

            $this->line(sprintf(
                '%s | %s | key=%s | %s',
                substr($n->id, 0, 8),
                class_basename($n->type),
                $uniqueKey,
                $n->created_at
            ));
        }

        // Check for duplicates by unique key
        $this->newLine();
        $this->info('Checking for duplicates...');

        $grouped = $notifications->groupBy(function ($n) {
            $data = json_decode($n->data);

            return $n->type.'-'.($data->reaction_id ?? $data->message_id ?? $data->comment_id ?? $data->reply_id ?? 'none');
        });

        $duplicates = $grouped->filter(fn ($group) => $group->count() > 1);

        if ($duplicates->isEmpty()) {
            $this->info('No duplicates found in recent notifications.');
        } else {
            $this->error('Found '.$duplicates->count().' duplicate groups!');
            foreach ($duplicates as $key => $group) {
                $this->line("  - {$key}: {$group->count()} entries");
            }
        }

        return 0;
    }
}
