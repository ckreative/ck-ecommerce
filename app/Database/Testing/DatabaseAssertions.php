<?php

namespace App\Database\Testing;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use PHPUnit\Framework\Assert;

trait DatabaseAssertions
{
    /**
     * Assert that a table uses UUID primary key
     */
    protected function assertTableUsesUuid(string $table, string $column = 'id'): void
    {
        $this->assertTrue(
            Schema::hasColumn($table, $column),
            "Column {$column} does not exist in table {$table}"
        );

        $columnType = Schema::getColumnType($table, $column);
        
        $this->assertContains(
            $columnType,
            ['uuid', 'char', 'string'],
            "Column {$column} in table {$table} is not a UUID type (found: {$columnType})"
        );
    }

    /**
     * Assert that a foreign key constraint exists
     */
    protected function assertForeignKeyExists(
        string $table,
        string $column,
        string $referencedTable,
        string $referencedColumn = 'id'
    ): void {
        $constraints = DB::select("
            SELECT CONSTRAINT_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = DATABASE()
                AND TABLE_NAME = ?
                AND COLUMN_NAME = ?
                AND REFERENCED_TABLE_NAME = ?
                AND REFERENCED_COLUMN_NAME = ?
        ", [$table, $column, $referencedTable, $referencedColumn]);

        $this->assertNotEmpty(
            $constraints,
            "Foreign key constraint not found: {$table}.{$column} -> {$referencedTable}.{$referencedColumn}"
        );
    }

    /**
     * Assert that an index exists
     */
    protected function assertIndexExists(string $table, $columns): void
    {
        if (!is_array($columns)) {
            $columns = [$columns];
        }

        $indexes = DB::select("SHOW INDEX FROM {$table}");
        $indexColumns = [];

        foreach ($indexes as $index) {
            if (!isset($indexColumns[$index->Key_name])) {
                $indexColumns[$index->Key_name] = [];
            }
            $indexColumns[$index->Key_name][] = $index->Column_name;
        }

        $found = false;
        foreach ($indexColumns as $indexName => $indexCols) {
            if ($indexCols === $columns || 
                (count($columns) === 1 && in_array($columns[0], $indexCols))) {
                $found = true;
                break;
            }
        }

        $this->assertTrue(
            $found,
            "Index not found on table {$table} for columns: " . implode(', ', $columns)
        );
    }

    /**
     * Assert that a unique constraint exists
     */
    protected function assertUniqueConstraintExists(string $table, $columns): void
    {
        if (!is_array($columns)) {
            $columns = [$columns];
        }

        $indexes = DB::select("
            SHOW INDEX FROM {$table}
            WHERE Non_unique = 0
        ");

        $uniqueIndexes = [];
        foreach ($indexes as $index) {
            if (!isset($uniqueIndexes[$index->Key_name])) {
                $uniqueIndexes[$index->Key_name] = [];
            }
            $uniqueIndexes[$index->Key_name][] = $index->Column_name;
        }

        $found = false;
        foreach ($uniqueIndexes as $indexName => $indexCols) {
            if ($indexCols === $columns || 
                (count($columns) === 1 && in_array($columns[0], $indexCols))) {
                $found = true;
                break;
            }
        }

        $this->assertTrue(
            $found,
            "Unique constraint not found on table {$table} for columns: " . implode(', ', $columns)
        );
    }

    /**
     * Assert that a check constraint exists (PostgreSQL)
     */
    protected function assertCheckConstraintExists(string $table, string $constraintName): void
    {
        if (config('database.default') !== 'pgsql') {
            $this->markTestSkipped('Check constraints test only runs on PostgreSQL');
        }

        $constraint = DB::select("
            SELECT conname
            FROM pg_constraint
            WHERE conrelid = ?::regclass
                AND contype = 'c'
                AND conname = ?
        ", [$table, $constraintName]);

        $this->assertNotEmpty(
            $constraint,
            "Check constraint {$constraintName} not found on table {$table}"
        );
    }

    /**
     * Assert that a table has soft deletes
     */
    protected function assertTableHasSoftDeletes(string $table): void
    {
        $this->assertTrue(
            Schema::hasColumn($table, 'deleted_at'),
            "Table {$table} does not have soft deletes (deleted_at column)"
        );
    }

    /**
     * Assert that a table has timestamps
     */
    protected function assertTableHasTimestamps(string $table): void
    {
        $this->assertTrue(
            Schema::hasColumn($table, 'created_at'),
            "Table {$table} does not have created_at column"
        );

        $this->assertTrue(
            Schema::hasColumn($table, 'updated_at'),
            "Table {$table} does not have updated_at column"
        );
    }

    /**
     * Assert that a JSON column exists and has proper type
     */
    protected function assertJsonColumn(string $table, string $column): void
    {
        $this->assertTrue(
            Schema::hasColumn($table, $column),
            "Column {$column} does not exist in table {$table}"
        );

        $columnType = Schema::getColumnType($table, $column);
        
        $this->assertContains(
            $columnType,
            ['json', 'jsonb', 'text'],
            "Column {$column} in table {$table} is not a JSON type (found: {$columnType})"
        );
    }

    /**
     * Assert that a migration can be rolled back
     */
    protected function assertMigrationReversible(string $migrationClass): void
    {
        // Run the migration
        $migration = new $migrationClass();
        $migration->up();
        
        // Get the table name from the migration
        $reflection = new \ReflectionClass($migration);
        $method = $reflection->getMethod('up');
        $source = file_get_contents($reflection->getFileName());
        
        preg_match("/Schema::create\('([^']+)'/", $source, $matches);
        $tableName = $matches[1] ?? null;
        
        if ($tableName) {
            $this->assertTrue(
                Schema::hasTable($tableName),
                "Table {$tableName} was not created by migration"
            );
        }
        
        // Roll back the migration
        $migration->down();
        
        if ($tableName) {
            $this->assertFalse(
                Schema::hasTable($tableName),
                "Table {$tableName} was not dropped by migration rollback"
            );
        }
    }

    /**
     * Assert database query count
     */
    protected function assertQueryCount(int $expected, callable $callback): void
    {
        DB::enableQueryLog();
        DB::flushQueryLog();
        
        $callback();
        
        $queries = DB::getQueryLog();
        $actualCount = count($queries);
        
        DB::disableQueryLog();
        
        $this->assertEquals(
            $expected,
            $actualCount,
            "Expected {$expected} queries, but {$actualCount} were executed"
        );
    }

    /**
     * Assert no N+1 queries
     */
    protected function assertNoNPlusOneQueries(callable $callback): void
    {
        DB::enableQueryLog();
        DB::flushQueryLog();
        
        $callback();
        
        $queries = DB::getQueryLog();
        DB::disableQueryLog();
        
        // Group queries by their base structure
        $queryPatterns = [];
        foreach ($queries as $query) {
            // Remove specific IDs and values to get the pattern
            $pattern = preg_replace('/\b\d+\b/', '?', $query['query']);
            $pattern = preg_replace('/\'[^\']*\'/', '?', $pattern);
            
            if (!isset($queryPatterns[$pattern])) {
                $queryPatterns[$pattern] = 0;
            }
            $queryPatterns[$pattern]++;
        }
        
        // Check for repeated patterns (potential N+1)
        $suspiciousPatterns = array_filter($queryPatterns, fn($count) => $count > 2);
        
        $this->assertEmpty(
            $suspiciousPatterns,
            'Potential N+1 query detected. Repeated query patterns: ' . 
            json_encode($suspiciousPatterns, JSON_PRETTY_PRINT)
        );
    }

    /**
     * Assert model uses UUID trait
     */
    protected function assertModelUsesUuid(string $modelClass): void
    {
        $reflection = new \ReflectionClass($modelClass);
        $traits = $reflection->getTraitNames();
        
        $this->assertContains(
            'App\Traits\HasUuid',
            $traits,
            "Model {$modelClass} does not use HasUuid trait"
        );
        
        $model = new $modelClass();
        
        $this->assertEquals(
            'string',
            $model->getKeyType(),
            "Model {$modelClass} key type is not string"
        );
        
        $this->assertFalse(
            $model->getIncrementing(),
            "Model {$modelClass} has incrementing enabled"
        );
    }

    /**
     * Assert factory generates valid data
     */
    protected function assertFactoryGeneratesValidData(string $factoryClass, array $requiredFields = []): void
    {
        $factory = new $factoryClass();
        $data = $factory->definition();
        
        // Check for UUID
        $this->assertArrayHasKey('id', $data, 'Factory does not generate ID');
        $this->assertMatchesRegularExpression(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i',
            $data['id'],
            'Factory does not generate valid UUID'
        );
        
        // Check required fields
        foreach ($requiredFields as $field) {
            $this->assertArrayHasKey(
                $field,
                $data,
                "Factory does not generate required field: {$field}"
            );
            
            $this->assertNotNull(
                $data[$field],
                "Factory generates null for required field: {$field}"
            );
        }
    }

    /**
     * Assert seeder runs without errors
     */
    protected function assertSeederRuns(string $seederClass): void
    {
        $seeder = new $seederClass();
        
        try {
            $seeder->run();
            $this->assertTrue(true); // Seeder ran successfully
        } catch (\Exception $e) {
            $this->fail("Seeder {$seederClass} failed: " . $e->getMessage());
        }
    }

    /**
     * Get table statistics
     */
    protected function getTableStats(string $table): array
    {
        $stats = [
            'row_count' => DB::table($table)->count(),
            'columns' => Schema::getColumnListing($table),
            'indexes' => [],
            'foreign_keys' => [],
        ];
        
        // Get indexes
        $indexes = DB::select("SHOW INDEX FROM {$table}");
        foreach ($indexes as $index) {
            if (!isset($stats['indexes'][$index->Key_name])) {
                $stats['indexes'][$index->Key_name] = [
                    'columns' => [],
                    'unique' => !$index->Non_unique,
                ];
            }
            $stats['indexes'][$index->Key_name]['columns'][] = $index->Column_name;
        }
        
        // Get foreign keys
        $foreignKeys = DB::select("
            SELECT 
                COLUMN_NAME,
                REFERENCED_TABLE_NAME,
                REFERENCED_COLUMN_NAME
            FROM information_schema.KEY_COLUMN_USAGE
            WHERE TABLE_SCHEMA = DATABASE()
                AND TABLE_NAME = ?
                AND REFERENCED_TABLE_NAME IS NOT NULL
        ", [$table]);
        
        foreach ($foreignKeys as $fk) {
            $stats['foreign_keys'][] = [
                'column' => $fk->COLUMN_NAME,
                'references' => $fk->REFERENCED_TABLE_NAME . '.' . $fk->REFERENCED_COLUMN_NAME,
            ];
        }
        
        return $stats;
    }
}