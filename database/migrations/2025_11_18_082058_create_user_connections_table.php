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
        Schema::create('user_connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('connector_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('connected_id')->constrained('users')->onDelete('cascade');
            $table->timestamps();

            $table->unique(['connector_id', 'connected_id']);
            $table->index('connector_id');
            $table->index('connected_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_connections');
    }
};
