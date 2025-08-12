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
        // Drop the category_tree view temporarily to allow column type changes
        \Illuminate\Support\Facades\DB::statement('DROP VIEW IF EXISTS category_tree');
        
        Schema::table('categories', function (Blueprint $table) {
            // Add organization_id if it doesn't exist
            if (!Schema::hasColumn('categories', 'organization_id')) {
                $table->uuid('organization_id')->nullable()->index()->after('id');
            }
            
            // Rename google_category_id to google_id if it exists
            if (Schema::hasColumn('categories', 'google_category_id')) {
                $table->renameColumn('google_category_id', 'google_id');
            } elseif (!Schema::hasColumn('categories', 'google_id')) {
                // Add google_id if neither exists
                $table->string('google_id')->nullable()->unique()->after('id');
                $table->index('google_id');
            }
            
            // Ensure path is string type (not text)
            if (Schema::hasColumn('categories', 'path')) {
                $table->string('path')->nullable()->change();
            }
        });
        
        // Add foreign key constraint for organization_id
        Schema::table('categories', function (Blueprint $table) {
            if (Schema::hasColumn('categories', 'organization_id')) {
                $table->foreign('organization_id')
                    ->references('id')
                    ->on('organizations')
                    ->onDelete('cascade')
                    ->onUpdate('cascade');
            }
        });
        
        // Recreate the category_tree view
        \Illuminate\Support\Facades\DB::statement("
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

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Drop the category_tree view temporarily to allow column type changes
        \Illuminate\Support\Facades\DB::statement('DROP VIEW IF EXISTS category_tree');
        
        Schema::table('categories', function (Blueprint $table) {
            // Drop foreign key constraint
            if (Schema::hasColumn('categories', 'organization_id')) {
                $table->dropForeign(['organization_id']);
            }
            
            // Drop organization_id
            if (Schema::hasColumn('categories', 'organization_id')) {
                $table->dropColumn('organization_id');
            }
            
            // Rename google_id back to google_category_id
            if (Schema::hasColumn('categories', 'google_id')) {
                $table->renameColumn('google_id', 'google_category_id');
            }
            
            // Change path back to text
            if (Schema::hasColumn('categories', 'path')) {
                $table->text('path')->nullable()->change();
            }
        });
        
        // Recreate the category_tree view
        \Illuminate\Support\Facades\DB::statement("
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
};
