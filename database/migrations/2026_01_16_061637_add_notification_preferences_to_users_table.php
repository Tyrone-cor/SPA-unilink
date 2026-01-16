<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'notification_preferences')) {
                $table->json('notification_preferences')->nullable()->after('profile_visibility');
            }
        });

        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'notifications_enabled')) {
                $table->boolean('notifications_enabled')->default(true)->after('notification_preferences');
            }
        });

        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'browser_notifications_enabled')) {
                $table->boolean('browser_notifications_enabled')->default(true)->after('notifications_enabled');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $columns = [];
            if (Schema::hasColumn('users', 'notification_preferences')) {
                $columns[] = 'notification_preferences';
            }
            if (Schema::hasColumn('users', 'notifications_enabled')) {
                $columns[] = 'notifications_enabled';
            }
            if (Schema::hasColumn('users', 'browser_notifications_enabled')) {
                $columns[] = 'browser_notifications_enabled';
            }
            if (count($columns) > 0) {
                $table->dropColumn($columns);
            }
        });
    }
};
