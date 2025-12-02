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
        Schema::table('groups', function (Blueprint $table) {
            $table->foreignId('school_id')->nullable()->after('organization_id')->constrained('schools')->nullOnDelete();
            $table->foreignId('campus_id')->nullable()->after('school_id')->constrained('campuses')->nullOnDelete();

            $table->index('school_id');
            $table->index('campus_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('groups', function (Blueprint $table) {
            $table->dropForeign(['school_id']);
            $table->dropForeign(['campus_id']);
            $table->dropColumn(['school_id', 'campus_id']);
        });
    }
};
