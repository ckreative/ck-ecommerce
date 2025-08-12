<?php

namespace App\Database\Testing;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

trait RefreshUuidDatabase
{
    use RefreshDatabase;

    /**
     * Setup UUID extension before migrations
     */
    protected function setUpTraits()
    {
        $uses = parent::setUpTraits();

        if (isset($uses[RefreshUuidDatabase::class])) {
            $this->ensureUuidSupport();
        }

        return $uses;
    }

    /**
     * Ensure UUID support is enabled
     */
    protected function ensureUuidSupport(): void
    {
        if ($this->isPostgreSQL()) {
            DB::statement('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
        }
    }

    /**
     * Check if using PostgreSQL
     */
    protected function isPostgreSQL(): bool
    {
        return config('database.default') === 'pgsql';
    }

    /**
     * Generate a UUID for testing
     */
    protected function generateTestUuid(): string
    {
        if ($this->isPostgreSQL()) {
            return DB::selectOne('SELECT uuid_generate_v4() as uuid')->uuid;
        }

        return (string) \Illuminate\Support\Str::uuid();
    }

    /**
     * Create test data with UUIDs
     */
    protected function createWithUuid(string $modelClass, array $attributes = [])
    {
        if (!isset($attributes['id'])) {
            $attributes['id'] = $this->generateTestUuid();
        }

        return $modelClass::factory()->create($attributes);
    }

    /**
     * Assert UUID format
     */
    protected function assertValidUuid($value, string $message = ''): void
    {
        $pattern = '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i';
        
        $this->assertMatchesRegularExpression(
            $pattern,
            $value,
            $message ?: "Value '{$value}' is not a valid UUID v4"
        );
    }

    /**
     * Assert model has UUID primary key
     */
    protected function assertHasUuidPrimaryKey($model): void
    {
        $this->assertValidUuid(
            $model->getKey(),
            get_class($model) . ' does not have a valid UUID primary key'
        );
    }

    /**
     * Create multiple test records with relationships
     */
    protected function createTestDataSet(array $structure): array
    {
        $data = [];

        DB::beginTransaction();

        try {
            foreach ($structure as $modelClass => $config) {
                $count = $config['count'] ?? 1;
                $relationships = $config['relationships'] ?? [];
                $attributes = $config['attributes'] ?? [];

                for ($i = 0; $i < $count; $i++) {
                    $model = $modelClass::factory();

                    if ($attributes) {
                        $model = $model->state($attributes);
                    }

                    foreach ($relationships as $relation => $relConfig) {
                        if (is_int($relConfig)) {
                            $model = $model->has(
                                $modelClass::factory()->count($relConfig),
                                $relation
                            );
                        } elseif (is_array($relConfig)) {
                            $relFactory = $relConfig['factory'] ?? $relation::factory();
                            $relCount = $relConfig['count'] ?? 1;
                            $relAttributes = $relConfig['attributes'] ?? [];

                            $model = $model->has(
                                $relFactory->count($relCount)->state($relAttributes),
                                $relation
                            );
                        }
                    }

                    $data[$modelClass][] = $model->create();
                }
            }

            DB::commit();
        } catch (\Exception $e) {
            DB::rollBack();
            throw $e;
        }

        return $data;
    }

    /**
     * Assert database has UUID record
     */
    protected function assertDatabaseHasUuid(string $table, string $id, array $data = []): void
    {
        $this->assertValidUuid($id);
        
        $query = array_merge(['id' => $id], $data);
        $this->assertDatabaseHas($table, $query);
    }

    /**
     * Assert database missing UUID record
     */
    protected function assertDatabaseMissingUuid(string $table, string $id): void
    {
        $this->assertValidUuid($id);
        $this->assertDatabaseMissing($table, ['id' => $id]);
    }

    /**
     * Clean up UUID test data
     */
    protected function cleanupTestUuids(array $uuids, string $table): void
    {
        DB::table($table)->whereIn('id', $uuids)->delete();
    }

    /**
     * Get database statistics for assertions
     */
    protected function getDatabaseStats(): array
    {
        $stats = [
            'query_count' => 0,
            'query_time' => 0,
            'tables' => [],
        ];

        if (DB::logging()) {
            $queries = DB::getQueryLog();
            $stats['query_count'] = count($queries);
            $stats['query_time'] = array_sum(array_column($queries, 'time'));
        }

        // Get table row counts
        $tables = DB::select('SHOW TABLES');
        $dbName = config('database.connections.mysql.database');
        $tableKey = "Tables_in_{$dbName}";

        foreach ($tables as $table) {
            $tableName = $table->$tableKey;
            if (!str_contains($tableName, 'migrations')) {
                $stats['tables'][$tableName] = DB::table($tableName)->count();
            }
        }

        return $stats;
    }

    /**
     * Assert efficient query execution
     */
    protected function assertEfficientQuery(callable $callback, int $maxQueries = 5, float $maxTime = 100): void
    {
        DB::enableQueryLog();
        DB::flushQueryLog();

        $startTime = microtime(true);
        $callback();
        $endTime = microtime(true);

        $queries = DB::getQueryLog();
        $queryCount = count($queries);
        $executionTime = ($endTime - $startTime) * 1000; // Convert to milliseconds

        DB::disableQueryLog();

        $this->assertLessThanOrEqual(
            $maxQueries,
            $queryCount,
            "Query count ({$queryCount}) exceeds maximum ({$maxQueries})"
        );

        $this->assertLessThanOrEqual(
            $maxTime,
            $executionTime,
            "Execution time ({$executionTime}ms) exceeds maximum ({$maxTime}ms)"
        );
    }
}