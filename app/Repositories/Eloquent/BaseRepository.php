<?php

namespace App\Repositories\Eloquent;

use App\Repositories\Contracts\BaseRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

abstract class BaseRepository implements BaseRepositoryInterface
{
    protected Model $model;
    protected Builder $query;
    protected array $with = [];
    protected array $orderBy = [];
    protected array $whereConditions = [];

    public function __construct(Model $model)
    {
        $this->model = $model;
        $this->resetQuery();
    }

    /**
     * Reset the query builder
     */
    protected function resetQuery(): void
    {
        $this->query = $this->model->newQuery();
        $this->with = [];
        $this->orderBy = [];
        $this->whereConditions = [];
    }

    /**
     * Apply stored conditions to query
     */
    protected function applyConditions(): Builder
    {
        $query = clone $this->query;

        if (!empty($this->with)) {
            $query->with($this->with);
        }

        foreach ($this->orderBy as $order) {
            $query->orderBy($order['column'], $order['direction']);
        }

        return $query;
    }

    /**
     * Get all records
     */
    public function all(): Collection
    {
        $result = $this->applyConditions()->get();
        $this->resetQuery();
        return $result;
    }

    /**
     * Get all records with specific columns
     */
    public function get(array $columns = ['*']): Collection
    {
        $result = $this->applyConditions()->get($columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Find record by ID
     */
    public function find(string $id, array $columns = ['*']): ?Model
    {
        $result = $this->applyConditions()->find($id, $columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Find record by ID or fail
     */
    public function findOrFail(string $id, array $columns = ['*']): Model
    {
        $result = $this->applyConditions()->findOrFail($id, $columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Find records by field
     */
    public function findBy(string $field, mixed $value, array $columns = ['*']): Collection
    {
        $result = $this->applyConditions()->where($field, $value)->get($columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Find first record by field
     */
    public function findOneBy(string $field, mixed $value, array $columns = ['*']): ?Model
    {
        $result = $this->applyConditions()->where($field, $value)->first($columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Find records where field is in array
     */
    public function findWhereIn(string $field, array $values, array $columns = ['*']): Collection
    {
        $result = $this->applyConditions()->whereIn($field, $values)->get($columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Find records where field is not in array
     */
    public function findWhereNotIn(string $field, array $values, array $columns = ['*']): Collection
    {
        $result = $this->applyConditions()->whereNotIn($field, $values)->get($columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Create new record
     */
    public function create(array $data): Model
    {
        return $this->model->create($data);
    }

    /**
     * Update record
     */
    public function update(string $id, array $data): bool
    {
        $record = $this->model->find($id);
        
        if (!$record) {
            return false;
        }

        return $record->update($data);
    }

    /**
     * Update or create record
     */
    public function updateOrCreate(array $attributes, array $values = []): Model
    {
        return $this->model->updateOrCreate($attributes, $values);
    }

    /**
     * Delete record
     */
    public function delete(string $id): bool
    {
        $record = $this->model->find($id);
        
        if (!$record) {
            return false;
        }

        return $record->delete();
    }

    /**
     * Delete multiple records
     */
    public function deleteWhere(array $conditions): int
    {
        $query = $this->model->newQuery();
        
        foreach ($conditions as $field => $value) {
            if (is_array($value)) {
                $query->whereIn($field, $value);
            } else {
                $query->where($field, $value);
            }
        }
        
        return $query->delete();
    }

    /**
     * Get paginated records
     */
    public function paginate(int $perPage = 15, array $columns = ['*']): LengthAwarePaginator
    {
        $result = $this->applyConditions()->paginate($perPage, $columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Get records with relationships
     */
    public function with(array $relations): self
    {
        $this->with = array_merge($this->with, $relations);
        $this->query->with($relations);
        return $this;
    }

    /**
     * Order records
     */
    public function orderBy(string $column, string $direction = 'asc'): self
    {
        $this->orderBy[] = ['column' => $column, 'direction' => $direction];
        $this->query->orderBy($column, $direction);
        return $this;
    }

    /**
     * Add where clause
     */
    public function where(string $field, mixed $operator = null, mixed $value = null): self
    {
        if (func_num_args() === 2) {
            $value = $operator;
            $operator = '=';
        }
        
        $this->query->where($field, $operator, $value);
        return $this;
    }

    /**
     * Add whereIn clause
     */
    public function whereIn(string $field, array $values): self
    {
        $this->query->whereIn($field, $values);
        return $this;
    }

    /**
     * Add whereNotIn clause
     */
    public function whereNotIn(string $field, array $values): self
    {
        $this->query->whereNotIn($field, $values);
        return $this;
    }

    /**
     * Add whereBetween clause
     */
    public function whereBetween(string $field, array $values): self
    {
        $this->query->whereBetween($field, $values);
        return $this;
    }

    /**
     * Count records
     */
    public function count(): int
    {
        $result = $this->query->count();
        $this->resetQuery();
        return $result;
    }

    /**
     * Check if record exists
     */
    public function exists(array $conditions): bool
    {
        $query = $this->model->newQuery();
        
        foreach ($conditions as $field => $value) {
            if (is_array($value)) {
                $query->whereIn($field, $value);
            } else {
                $query->where($field, $value);
            }
        }
        
        return $query->exists();
    }

    /**
     * Get first record
     */
    public function first(array $columns = ['*']): ?Model
    {
        $result = $this->applyConditions()->first($columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Get last record
     */
    public function last(array $columns = ['*']): ?Model
    {
        $result = $this->applyConditions()
            ->orderBy('created_at', 'desc')
            ->first($columns);
        $this->resetQuery();
        return $result;
    }

    /**
     * Begin database transaction
     */
    public function beginTransaction(): void
    {
        DB::beginTransaction();
    }

    /**
     * Commit database transaction
     */
    public function commit(): void
    {
        DB::commit();
    }

    /**
     * Rollback database transaction
     */
    public function rollback(): void
    {
        DB::rollBack();
    }

    /**
     * Reset query
     */
    public function reset(): self
    {
        $this->resetQuery();
        return $this;
    }

    /**
     * Get the model instance
     */
    protected function getModel(): Model
    {
        return $this->model;
    }

    /**
     * Get a new query builder instance
     */
    protected function newQuery(): Builder
    {
        return $this->model->newQuery();
    }
}