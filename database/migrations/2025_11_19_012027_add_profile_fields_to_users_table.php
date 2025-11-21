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
            // Note: username, bio, avatar, background_photo, phone, student_id, role, qr_code_path, school_id already exist

            // Academic Information
            $table->foreignId('campus_id')->nullable()->constrained()->nullOnDelete()->after('school_id');
            $table->string('campus')->nullable()->after('campus_id'); // Backward compatibility
            $table->string('course_program')->nullable()->after('campus');
            $table->string('year_level', 50)->nullable()->after('course_program');
            $table->string('section', 10)->nullable()->after('year_level');
            $table->enum('enrollment_status', ['active', 'loa', 'graduated'])->nullable()->after('section');
            $table->string('college_department')->nullable()->after('enrollment_status');

            // Personal Information
            $table->string('contact_number', 20)->nullable()->after('college_department');
            $table->text('address')->nullable()->after('contact_number');
            $table->date('birthdate')->nullable()->after('address');

            // Teacher Information
            $table->string('faculty_id')->nullable()->after('birthdate');

            // Platform-Specific Info
            $table->json('skills_interests')->nullable()->after('faculty_id');
            $table->json('social_links')->nullable()->after('skills_interests');
            $table->json('achievements')->nullable()->after('social_links');

            // Privacy Settings
            $table->json('profile_visibility')->nullable()->after('achievements');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['campus_id']);

            $table->dropColumn([
                'campus_id',
                'campus',
                'course_program',
                'year_level',
                'section',
                'enrollment_status',
                'college_department',
                'contact_number',
                'address',
                'birthdate',
                'faculty_id',
                'skills_interests',
                'social_links',
                'achievements',
                'profile_visibility',
            ]);
        });
    }
};
