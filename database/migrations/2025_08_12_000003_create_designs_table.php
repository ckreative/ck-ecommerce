<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('designs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('organization_id')->index();
            $table->uuid('designer_id')->index();
            
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('file_path');
            $table->enum('file_type', ['png', 'jpeg', 'jpg', 'svg', 'pdf'])->index();
            $table->integer('file_size');
            $table->string('mime_type');
            
            $table->string('thumbnail_path')->nullable();
            $table->json('dimensions')->nullable();
            $table->json('colors')->nullable();
            
            $table->decimal('commission_percentage', 5, 2)->default(10.00);
            $table->decimal('flat_fee', 10, 2)->nullable();
            $table->enum('commission_type', ['percentage', 'flat', 'both'])->default('percentage');
            
            $table->enum('status', ['draft', 'pending_approval', 'approved', 'rejected', 'archived'])->default('draft');
            $table->enum('license_type', ['exclusive', 'non_exclusive', 'royalty_free'])->default('non_exclusive');
            
            $table->integer('usage_count')->default(0);
            $table->decimal('total_earnings', 12, 2)->default(0);
            $table->decimal('pending_earnings', 10, 2)->default(0);
            $table->decimal('paid_earnings', 10, 2)->default(0);
            
            $table->json('tags')->nullable();
            $table->json('metadata')->nullable();
            $table->json('settings')->nullable();
            
            $table->timestamp('approved_at')->nullable();
            $table->uuid('approved_by')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->uuid('archived_by')->nullable();
            
            $table->timestamps();
            
            $table->foreign('organization_id')->references('id')->on('organizations')->onDelete('cascade');
            $table->foreign('designer_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('approved_by')->references('id')->on('users')->onDelete('set null');
            $table->foreign('archived_by')->references('id')->on('users')->onDelete('set null');
            
            $table->index(['organization_id', 'status']);
            $table->index(['designer_id', 'status']);
            $table->index('commission_type');
            $table->index('license_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('designs');
    }
};