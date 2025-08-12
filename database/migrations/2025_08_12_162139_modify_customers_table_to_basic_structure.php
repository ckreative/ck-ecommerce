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
        Schema::table('customers', function (Blueprint $table) {
            // Drop columns that shouldn't exist per requirements
            $table->dropColumn([
                'date_of_birth',
                'gender',
                'city',
                'state',
                'postal_code',
                'country',
                'status',
                'customer_type',
                'segment',
                'lifetime_value',
                'order_count',
                'average_order_value',
                'last_order_at',
                'first_order_at',
                'accepts_marketing',
                'tags',
                'archived_at',
                'archived_by',
                'archived_reason',
                'metadata'
            ]);
            
            // Change notes from json to text if it exists as json
            if (Schema::hasColumn('customers', 'notes')) {
                $table->dropColumn('notes');
            }
            $table->text('notes')->nullable()->after('address');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            // Add back the columns that were dropped
            $table->date('date_of_birth')->nullable();
            $table->enum('gender', ['male', 'female', 'other', 'prefer_not_to_say'])->nullable();
            $table->string('city')->nullable();
            $table->string('state')->nullable();
            $table->string('postal_code')->nullable();
            $table->string('country', 2)->nullable();
            $table->enum('status', ['active', 'inactive', 'archived'])->default('active');
            $table->enum('customer_type', ['individual', 'business'])->default('individual');
            $table->enum('segment', ['new', 'returning', 'vip', 'at_risk'])->default('new');
            $table->decimal('lifetime_value', 12, 2)->default(0);
            $table->integer('order_count')->default(0);
            $table->decimal('average_order_value', 10, 2)->default(0);
            $table->timestamp('last_order_at')->nullable();
            $table->timestamp('first_order_at')->nullable();
            $table->boolean('accepts_marketing')->default(false);
            $table->json('tags')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->uuid('archived_by')->nullable();
            $table->text('archived_reason')->nullable();
            $table->json('metadata')->nullable();
            
            // Change notes back to json
            $table->dropColumn('notes');
            $table->json('notes')->nullable();
        });
    }
};
