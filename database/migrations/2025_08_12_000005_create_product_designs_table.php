<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_designs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('product_id')->index();
            $table->uuid('design_id')->index();
            
            $table->decimal('commission_percentage', 5, 2)->nullable();
            $table->decimal('flat_fee', 10, 2)->nullable();
            $table->enum('commission_type', ['percentage', 'flat', 'both', 'inherit'])->default('inherit');
            
            $table->boolean('is_primary')->default(false);
            $table->integer('position')->default(0);
            $table->enum('placement', ['front', 'back', 'sleeve', 'pocket', 'all_over', 'custom'])->default('front');
            
            $table->json('customization_options')->nullable();
            $table->json('metadata')->nullable();
            
            $table->timestamp('associated_at');
            $table->uuid('associated_by')->nullable();
            
            $table->timestamps();
            
            $table->foreign('product_id')->references('id')->on('products')->onDelete('cascade');
            $table->foreign('design_id')->references('id')->on('designs')->onDelete('cascade');
            $table->foreign('associated_by')->references('id')->on('users')->onDelete('set null');
            
            $table->unique(['product_id', 'design_id', 'placement']);
            $table->index(['product_id', 'is_primary']);
            $table->index('placement');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_designs');
    }
};