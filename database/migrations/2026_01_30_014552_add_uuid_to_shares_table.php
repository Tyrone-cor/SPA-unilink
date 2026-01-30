<?php

use App\Models\Share;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('shares', function (Blueprint $table) {
            $table->uuid('uuid')->after('id')->nullable();
        });

        // Generate UUIDs for existing shares
        Share::whereNull('uuid')->chunk(100, function ($shares) {
            $shares->each(function ($share) {
                $share->uuid = Str::uuid()->toString();
                $share->save();
            });
        });

        // Make UUID required and unique after populating existing records
        Schema::table('shares', function (Blueprint $table) {
            $table->uuid('uuid')->nullable(false)->unique()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('shares', function (Blueprint $table) {
            $table->dropColumn('uuid');
        });
    }
};
