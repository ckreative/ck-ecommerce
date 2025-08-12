<?php

namespace App\Database\Migrations;

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;

abstract class BaseMigration extends Migration
{
    protected function createUuidTable(string $tableName, callable $callback): void
    {
        Schema::create($tableName, function (Blueprint $table) use ($callback) {
            $table->uuid('id')->primary();
            
            $callback($table);
            
            $table->timestamps();
            
            if (DB::getDriverName() === 'pgsql') {
                DB::statement("CREATE INDEX idx_{$tableName}_created_at ON {$tableName} (created_at DESC)");
            }
        });
        
        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE {$tableName} ALTER COLUMN id SET DEFAULT gen_random_uuid()");
        }
    }
    
    protected function addMultiTenantFields(Blueprint $table): void
    {
        $table->uuid('organization_id')->index();
        $table->uuid('shop_id')->nullable()->index();
        
        $table->foreign('organization_id')
            ->references('id')
            ->on('organizations')
            ->onDelete('cascade');
            
        $table->foreign('shop_id')
            ->references('id')
            ->on('shops')
            ->onDelete('cascade');
    }
    
    protected function addAuditFields(Blueprint $table, string $prefix = ''): void
    {
        $createdBy = $prefix ? "{$prefix}_created_by" : 'created_by';
        $updatedBy = $prefix ? "{$prefix}_updated_by" : 'updated_by';
        
        $table->uuid($createdBy)->nullable()->index();
        $table->uuid($updatedBy)->nullable()->index();
        
        $table->foreign($createdBy)
            ->references('id')
            ->on('users')
            ->onDelete('set null');
            
        $table->foreign($updatedBy)
            ->references('id')
            ->on('users')
            ->onDelete('set null');
    }
}