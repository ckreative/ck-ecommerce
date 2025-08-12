<?php

namespace App\Repositories\Contracts;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Pagination\LengthAwarePaginator;

interface BaseRepositoryInterface
{
    /**
     * Get all records
     */
    public function all(): Collection;

    /**
     * Get all records with specific columns
     */
    public function get(array $columns = ['*']): Collection;

    /**
     * Find record by ID
     */
    public function find(string $id, array $columns = ['*']): ?Model;

    /**
     * Find record by ID or fail
     */
    public function findOrFail(string $id, array $columns = ['*']): Model;

    /**
     * Find records by field
     */
    public function findBy(string $field, mixed $value, array $columns = ['*']): Collection;

    /**
     * Find first record by field
     */
    public function findOneBy(string $field, mixed $value, array $columns = ['*']): ?Model;

    /**
     * Find records where field is in array
     */
    public function findWhereIn(string $field, array $values, array $columns = ['*']): Collection;

    /**
     * Find records where field is not in array
     */
    public function findWhereNotIn(string $field, array $values, array $columns = ['*']): Collection;

    /**
     * Create new record
     */
    public function create(array $data): Model;

    /**
     * Update record
     */
    public function update(string $id, array $data): bool;

    /**
     * Update or create record
     */
    public function updateOrCreate(array $attributes, array $values = []): Model;

    /**
     * Delete record
     */
    public function delete(string $id): bool;

    /**
     * Delete multiple records
     */
    public function deleteWhere(array $conditions): int;

    /**
     * Get paginated records
     */
    public function paginate(int $perPage = 15, array $columns = ['*']): LengthAwarePaginator;

    /**
     * Get records with relationships
     */
    public function with(array $relations): self;

    /**
     * Order records
     */
    public function orderBy(string $column, string $direction = 'asc'): self;

    /**
     * Add where clause
     */
    public function where(string $field, mixed $operator = null, mixed $value = null): self;

    /**
     * Add whereIn clause
     */
    public function whereIn(string $field, array $values): self;

    /**
     * Add whereNotIn clause
     */
    public function whereNotIn(string $field, array $values): self;

    /**
     * Add whereBetween clause
     */
    public function whereBetween(string $field, array $values): self;

    /**
     * Count records
     */
    public function count(): int;

    /**
     * Check if record exists
     */
    public function exists(array $conditions): bool;

    /**
     * Get first record
     */
    public function first(array $columns = ['*']): ?Model;

    /**
     * Get last record
     */
    public function last(array $columns = ['*']): ?Model;

    /**
     * Begin database transaction
     */
    public function beginTransaction(): void;

    /**
     * Commit database transaction
     */
    public function commit(): void;

    /**
     * Rollback database transaction
     */
    public function rollback(): void;

    /**
     * Reset query
     */
    public function reset(): self;
}