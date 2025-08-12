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
        Schema::table('products', function (Blueprint $table) {
            // Add missing columns that the seeder expects
            $table->decimal('compare_at_price', 10, 2)->nullable()->after('price');
            $table->decimal('cost_per_item', 10, 2)->nullable()->after('compare_at_price');
            $table->boolean('track_quantity')->default(true)->after('cost_per_item');
            $table->boolean('allow_backorder')->default(false)->after('track_quantity');
            $table->integer('low_stock_threshold')->default(10)->after('allow_backorder');
            
            // Physical attributes
            $table->decimal('weight', 8, 2)->nullable()->after('low_stock_threshold');
            $table->string('weight_unit', 10)->default('kg')->after('weight');
            
            // Additional flags
            $table->boolean('featured')->default(false)->after('meta_description');
            $table->boolean('digital')->default(false)->after('featured');
            $table->boolean('tax_exempt')->default(false)->after('digital');
            
            // Tags and options
            $table->json('tags')->nullable()->after('tax_exempt');
            $table->json('options')->nullable()->after('tags');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn([
                'compare_at_price',
                'cost_per_item',
                'track_quantity',
                'allow_backorder',
                'low_stock_threshold',
                'weight',
                'weight_unit',
                'featured',
                'digital',
                'tax_exempt',
                'tags',
                'options'
            ]);
        });
    }
};