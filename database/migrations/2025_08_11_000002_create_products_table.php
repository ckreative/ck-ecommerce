<?php

namespace Database\Migrations;

use App\Database\Migrations\BaseMigration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends BaseMigration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $this->enableUuidExtension();
        
        Schema::create('products', function (Blueprint $table) {
            // Primary key
            $this->uuidPrimaryKey($table);
            
            // Foreign keys
            $this->foreignUuid($table, 'shop_id', 'shops');
            $this->nullableForeignUuid($table, 'category_id', 'categories');
            
            // Basic information
            $table->string('name');
            $this->slugColumn($table);
            $table->string('sku')->unique();
            $table->text('description')->nullable();
            $table->text('short_description')->nullable();
            
            // Pricing
            $table->decimal('price', 10, 2);
            $table->decimal('compare_price', 10, 2)->nullable();
            $table->decimal('cost', 10, 2)->nullable();
            
            // Inventory
            $table->integer('quantity')->default(0);
            $table->integer('reserved_quantity')->default(0);
            $table->boolean('track_inventory')->default(true);
            $table->boolean('allow_backorders')->default(false);
            
            // Media
            $table->string('featured_image')->nullable();
            $this->jsonbWithIndex($table, 'images', 'products');
            
            // SEO
            $table->string('meta_title')->nullable();
            $table->text('meta_description')->nullable();
            $table->json('meta_keywords')->nullable();
            
            // Settings and metadata
            $this->jsonbWithIndex($table, 'attributes', 'products');
            $this->jsonbWithIndex($table, 'variants', 'products');
            $this->jsonbWithIndex($table, 'settings', 'products');
            
            // Status and visibility
            $this->statusColumn($table, ['active', 'inactive', 'draft', 'archived'], 'draft');
            $table->boolean('is_featured')->default(false)->index();
            $table->boolean('is_digital')->default(false);
            $table->datetime('published_at')->nullable()->index();
            
            // Analytics
            $table->integer('views_count')->default(0);
            $table->integer('sales_count')->default(0);
            $table->decimal('rating_average', 3, 2)->nullable();
            $table->integer('rating_count')->default(0);
            
            // Audit
            $this->auditColumns($table);
            $this->timestampsWithIndexes($table);
            $this->softDeletesWithIndex($table);
        });
        
        // Create JSONB indexes
        $this->createJsonbIndex('products', 'images');
        $this->createJsonbIndex('products', 'attributes');
        $this->createJsonbIndex('products', 'variants');
        $this->createJsonbIndex('products', 'settings');
        
        // Add composite indexes for common queries
        $this->compositeIndex(
            Schema::getConnection()->getTablePrefix() . 'products',
            ['shop_id', 'status', 'published_at'],
            'idx_products_shop_status_published'
        );
        
        $this->compositeIndex(
            Schema::getConnection()->getTablePrefix() . 'products',
            ['shop_id', 'is_featured', 'status'],
            'idx_products_shop_featured_status'
        );
        
        // Add partial indexes for active products (PostgreSQL)
        if ($this->isPostgreSQL()) {
            $this->partialIndex(
                'products',
                ['shop_id', 'published_at'],
                "status = 'active' AND deleted_at IS NULL",
                'idx_products_active'
            );
            
            // GIN index for full-text search
            DB::statement("
                CREATE INDEX idx_products_search 
                ON products 
                USING GIN (to_tsvector('english', name || ' ' || COALESCE(description, '')))
            ");
            
            // Check constraint for price validation
            DB::statement("
                ALTER TABLE products 
                ADD CONSTRAINT check_products_price 
                CHECK (price >= 0 AND (compare_price IS NULL OR compare_price >= price))
            ");
            
            // Check constraint for inventory
            DB::statement("
                ALTER TABLE products 
                ADD CONSTRAINT check_products_inventory 
                CHECK (quantity >= 0 AND reserved_quantity >= 0 AND reserved_quantity <= quantity)
            ");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Drop constraints first
        if ($this->isPostgreSQL()) {
            DB::statement('DROP INDEX IF EXISTS idx_products_search');
            DB::statement('DROP INDEX IF EXISTS idx_products_active');
            DB::statement('ALTER TABLE products DROP CONSTRAINT IF EXISTS check_products_price');
            DB::statement('ALTER TABLE products DROP CONSTRAINT IF EXISTS check_products_inventory');
        }
        
        $this->dropIndexIfExists('products', 'idx_products_shop_status_published');
        $this->dropIndexIfExists('products', 'idx_products_shop_featured_status');
        
        Schema::dropIfExists('products');
    }
};