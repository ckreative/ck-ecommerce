<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            if (!Schema::hasColumn('categories', 'google_category_id')) {
                $table->string('google_category_id')->nullable()->unique()->after('id');
            }
            if (!Schema::hasColumn('categories', 'path')) {
                $table->text('path')->nullable()->after('name');
            }
            if (!Schema::hasColumn('categories', 'level')) {
                $table->integer('level')->default(0)->after('parent_id');
            }
            if (!Schema::hasColumn('categories', 'imported_at')) {
                $table->timestamp('imported_at')->nullable();
            }
            if (!Schema::hasColumn('categories', 'is_importable')) {
                $table->boolean('is_importable')->default(true);
            }
            
            $table->index('google_category_id');
            $table->index('level');
            $table->index('imported_at');
        });
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn(['google_category_id', 'path', 'level', 'imported_at', 'is_importable']);
        });
    }
};