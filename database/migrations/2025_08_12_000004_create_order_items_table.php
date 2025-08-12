<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('order_id')->index();
            $table->uuid('product_id')->index();
            $table->uuid('design_id')->nullable()->index();
            
            $table->string('product_name');
            $table->string('product_sku');
            $table->json('product_snapshot')->nullable();
            
            $table->integer('quantity');
            $table->decimal('price', 10, 2);
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->decimal('tax_amount', 10, 2)->default(0);
            $table->decimal('line_total', 10, 2);
            
            $table->decimal('commission_rate', 5, 2)->nullable();
            $table->decimal('commission_amount', 10, 2)->default(0);
            $table->enum('commission_status', ['pending', 'approved', 'paid', 'cancelled'])->default('pending');
            
            $table->json('customization')->nullable();
            $table->json('metadata')->nullable();
            
            $table->enum('fulfillment_status', ['unfulfilled', 'fulfilled', 'returned', 'refunded'])->default('unfulfilled');
            $table->timestamp('fulfilled_at')->nullable();
            
            $table->timestamps();
            
            $table->foreign('order_id')->references('id')->on('orders')->onDelete('cascade');
            $table->foreign('product_id')->references('id')->on('products')->onDelete('restrict');
            $table->foreign('design_id')->references('id')->on('designs')->onDelete('set null');
            
            $table->index(['order_id', 'fulfillment_status']);
            $table->index('commission_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
    }
};