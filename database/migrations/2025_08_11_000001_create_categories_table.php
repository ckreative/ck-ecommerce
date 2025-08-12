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
        
        Schema::create('categories', function (Blueprint $table) {
            // Primary key
            $this->uuidPrimaryKey($table);
            
            // Foreign keys
            $this->foreignUuid($table, 'shop_id', 'shops');
            // Self-referential foreign key added after table creation
            $table->uuid('parent_id')->nullable()->index();
            
            // Basic information
            $table->string('name');
            $this->slugColumn($table);
            $table->text('description')->nullable();
            
            // Hierarchy
            $table->integer('position')->default(0);
            $table->integer('depth')->default(0);
            $table->string('path')->nullable()->index(); // e.g., "uuid1/uuid2/uuid3"
            
            // Media
            $table->string('image')->nullable();
            $table->string('banner')->nullable();
            $table->string('icon')->nullable();
            
            // SEO
            $table->string('meta_title')->nullable();
            $table->text('meta_description')->nullable();
            
            // Settings
            $this->jsonbWithIndex($table, 'settings', 'categories');
            $this->statusColumn($table);
            $table->boolean('is_featured')->default(false)->index();
            
            // Analytics
            $table->integer('products_count')->default(0);
            $table->integer('views_count')->default(0);
            
            // Audit
            $this->auditColumns($table);
            $this->timestampsWithIndexes($table);
            $this->softDeletesWithIndex($table);
        });
        
        // Add self-referential foreign key constraint
        Schema::table('categories', function (Blueprint $table) {
            $table->foreign('parent_id')->references('id')->on('categories')
                ->onDelete('set null')
                ->onUpdate('cascade');
        });
        
        // Create JSONB indexes
        $this->createJsonbIndex('categories', 'settings');
        
        // Composite indexes
        $this->compositeIndex(
            Schema::getConnection()->getTablePrefix() . 'categories',
            ['shop_id', 'parent_id', 'position'],
            'idx_categories_hierarchy'
        );
        
        $this->compositeIndex(
            Schema::getConnection()->getTablePrefix() . 'categories',
            ['shop_id', 'status', 'is_featured'],
            'idx_categories_shop_featured'
        );
        
        // Unique constraint for slug within shop
        $this->compositeUnique(
            Schema::getConnection()->getTablePrefix() . 'categories',
            ['shop_id', 'slug'],
            'uniq_categories_shop_slug'
        );
        
        // PostgreSQL specific optimizations
        if ($this->isPostgreSQL()) {
            // Partial index for root categories
            $this->partialIndex(
                'categories',
                ['shop_id', 'position'],
                'parent_id IS NULL AND deleted_at IS NULL',
                'idx_categories_root'
            );
            
            // Recursive CTE view for category tree
            DB::statement("
                CREATE OR REPLACE VIEW category_tree AS
                WITH RECURSIVE tree AS (
                    SELECT 
                        id, shop_id, parent_id, name, slug, path, depth, position,
                        ARRAY[position] as sort_path
                    FROM categories
                    WHERE parent_id IS NULL AND deleted_at IS NULL
                    
                    UNION ALL
                    
                    SELECT 
                        c.id, c.shop_id, c.parent_id, c.name, c.slug, c.path, c.depth, c.position,
                        tree.sort_path || c.position
                    FROM categories c
                    INNER JOIN tree ON c.parent_id = tree.id
                    WHERE c.deleted_at IS NULL
                )
                SELECT * FROM tree
                ORDER BY sort_path
            ");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if ($this->isPostgreSQL()) {
            DB::statement('DROP VIEW IF EXISTS category_tree');
            DB::statement('DROP INDEX IF EXISTS idx_categories_root');
        }
        
        $this->dropIndexIfExists('categories', 'idx_categories_hierarchy');
        $this->dropIndexIfExists('categories', 'idx_categories_shop_featured');
        $this->dropIndexIfExists('categories', 'uniq_categories_shop_slug');
        
        Schema::dropIfExists('categories');
    }
};