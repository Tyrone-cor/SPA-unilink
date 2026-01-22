<?php

namespace App\Console\Commands;

use App\Models\Scholarship;
use Illuminate\Console\Command;

class GenerateScholarshipSlugs extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'scholarships:generate-slugs';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate slugs for scholarships that do not have one';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $scholarships = Scholarship::whereNull('slug')
            ->orWhere('slug', '')
            ->get();

        if ($scholarships->isEmpty()) {
            $this->info('All scholarships already have slugs.');

            return self::SUCCESS;
        }

        $this->info("Generating slugs for {$scholarships->count()} scholarships...");

        $bar = $this->output->createProgressBar($scholarships->count());
        $bar->start();

        foreach ($scholarships as $scholarship) {
            $scholarship->slug = Scholarship::generateUniqueSlug($scholarship->title);
            $scholarship->save();
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info('Slugs generated successfully!');

        return self::SUCCESS;
    }
}
