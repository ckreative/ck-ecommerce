<?php

namespace App\Transformers;

use Illuminate\Support\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Pagination\LengthAwarePaginator;

abstract class BaseTransformer
{
    /**
     * Relationships to always include
     */
    protected array $defaultIncludes = [];
    
    /**
     * Relationships available for inclusion
     */
    protected array $availableIncludes = [];
    
    /**
     * Transform a single model
     */
    abstract public function transform($model): array|object;
    
    /**
     * Transform a collection of models
     */
    public function transformCollection(Collection $collection): array
    {
        return $collection->map(fn($item) => $this->transform($item))->toArray();
    }
    
    /**
     * Transform paginated results
     */
    public function transformPaginated(LengthAwarePaginator $paginator): array
    {
        return [
            'data' => $this->transformCollection(collect($paginator->items())),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'links' => [
                'first' => $paginator->url(1),
                'last' => $paginator->url($paginator->lastPage()),
                'prev' => $paginator->previousPageUrl(),
                'next' => $paginator->nextPageUrl(),
            ],
        ];
    }
    
    /**
     * Include a value only when condition is true
     */
    protected function when(bool $condition, mixed $value, mixed $default = null): mixed
    {
        return $condition ? $value : $default;
    }
    
    /**
     * Include a value only when it's not null
     */
    protected function whenNotNull(mixed $value): mixed
    {
        return $value !== null ? $value : null;
    }
    
    /**
     * Include a value only when it's not empty
     */
    protected function whenNotEmpty(mixed $value): mixed
    {
        return !empty($value) ? $value : null;
    }
    
    /**
     * Include a relationship if it's loaded
     */
    protected function whenLoaded(Model $model, string $relationship, callable $callback = null): mixed
    {
        if (!$model->relationLoaded($relationship)) {
            return null;
        }
        
        $related = $model->getRelation($relationship);
        
        if ($callback) {
            return $callback($related);
        }
        
        return $related;
    }
    
    /**
     * Transform a date to ISO string
     */
    protected function transformDate($date): ?string
    {
        if (!$date) {
            return null;
        }
        
        if (is_string($date)) {
            return $date;
        }
        
        return $date->toISOString();
    }
    
    /**
     * Transform a boolean value
     */
    protected function transformBoolean($value): bool
    {
        return (bool) $value;
    }
    
    /**
     * Transform a decimal/money value
     */
    protected function transformMoney($value, int $decimals = 2): ?float
    {
        if ($value === null) {
            return null;
        }
        
        return round((float) $value, $decimals);
    }
    
    /**
     * Transform JSON to array
     */
    protected function transformJson($value): array
    {
        if (!$value) {
            return [];
        }
        
        if (is_string($value)) {
            return json_decode($value, true) ?? [];
        }
        
        if (is_array($value)) {
            return $value;
        }
        
        return [];
    }
    
    /**
     * Get only specific fields from transformation
     */
    public function only(array $fields): array
    {
        $transformed = $this->transform(...func_get_args());
        
        if (is_object($transformed)) {
            $transformed = (array) $transformed;
        }
        
        return array_intersect_key($transformed, array_flip($fields));
    }
    
    /**
     * Exclude specific fields from transformation
     */
    public function except(array $fields): array
    {
        $transformed = $this->transform(...func_get_args());
        
        if (is_object($transformed)) {
            $transformed = (array) $transformed;
        }
        
        return array_diff_key($transformed, array_flip($fields));
    }
    
    /**
     * Include additional data in transformation
     */
    protected function includeRelation(Model $model, string $relation, string $transformer = null): mixed
    {
        if (!$model->relationLoaded($relation)) {
            return null;
        }
        
        $related = $model->getRelation($relation);
        
        if (!$related) {
            return null;
        }
        
        if ($transformer) {
            $transformerInstance = new $transformer();
            
            if ($related instanceof Collection) {
                return $transformerInstance->transformCollection($related);
            }
            
            return $transformerInstance->transform($related);
        }
        
        return $related;
    }
    
    /**
     * Check if should include a relationship
     */
    protected function shouldInclude(string $include): bool
    {
        return in_array($include, $this->defaultIncludes) || 
               (request()->has('include') && 
                in_array($include, explode(',', request('include'))));
    }
}