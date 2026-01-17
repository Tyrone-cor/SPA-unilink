<?php

namespace App\Console\Commands;

use App\Models\Post;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class GeneratePostUuids extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'posts:generate-uuids';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate UUIDs for existing posts that do not have them';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $postsWithoutUuid = Post::whereNull('uuid')->get();

        if ($postsWithoutUuid->isEmpty()) {
            $this->info('All posts already have UUIDs.');

            return self::SUCCESS;
        }

        $this->info("Found {$postsWithoutUuid->count()} posts without UUIDs.");

        $bar = $this->output->createProgressBar($postsWithoutUuid->count());
        $bar->start();

        foreach ($postsWithoutUuid as $post) {
            $post->uuid = Str::uuid()->toString();
            $post->save();
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();

        $this->info('Successfully generated UUIDs for all posts.');

        return self::SUCCESS;
    }
}
