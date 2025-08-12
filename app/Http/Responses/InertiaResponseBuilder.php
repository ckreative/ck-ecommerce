<?php

namespace App\Http\Responses;

use Inertia\Inertia;
use Inertia\Response;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class InertiaResponseBuilder
{
    private string $component;
    private array $props = [];
    private array $lazyProps = [];
    private array $alwaysProps = [];
    
    public function __construct(string $component)
    {
        $this->component = $component;
    }
    
    /**
     * Create a new response builder instance
     */
    public static function make(string $component): static
    {
        return new static($component);
    }
    
    /**
     * Add a model with transformer
     */
    public function withModel($model, string $transformerOrDto, string $key = null): static
    {
        if (!$model) {
            return $this;
        }
        
        $key = $key ?: lcfirst(class_basename($model));
        
        if (is_subclass_of($transformerOrDto, 'App\DTOs\BaseDTO')) {
            $this->props[$key] = $transformerOrDto::fromModel($model);
        } else {
            $transformer = new $transformerOrDto();
            $this->props[$key] = $transformer->transform($model);
        }
        
        return $this;
    }
    
    /**
     * Add a collection with transformer
     */
    public function withCollection($collection, string $transformerOrDto, string $key): static
    {
        if (is_subclass_of($transformerOrDto, 'App\DTOs\BaseDTO')) {
            $this->props[$key] = $transformerOrDto::collection($collection);
        } else {
            $transformer = new $transformerOrDto();
            $this->props[$key] = $transformer->transformCollection($collection);
        }
        
        return $this;
    }
    
    /**
     * Add paginated data with transformer
     */
    public function withPaginated(LengthAwarePaginator $paginator, string $transformerOrDto, string $key = 'paginated'): static
    {
        if (is_subclass_of($transformerOrDto, 'App\DTOs\BaseDTO')) {
            $data = $transformerOrDto::collection($paginator->items());
        } else {
            $transformer = new $transformerOrDto();
            $data = $transformer->transformCollection(collect($paginator->items()));
        }
        
        $this->props[$key] = [
            'data' => $data,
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
        
        return $this;
    }
    
    /**
     * Add custom props
     */
    public function with(string $key, mixed $value): static
    {
        $this->props[$key] = $value;
        return $this;
    }
    
    /**
     * Add multiple props
     */
    public function withMany(array $props): static
    {
        $this->props = array_merge($this->props, $props);
        return $this;
    }
    
    /**
     * Add stats data
     */
    public function withStats(array $stats): static
    {
        $this->props['stats'] = $stats;
        return $this;
    }
    
    /**
     * Add filters
     */
    public function withFilters(array $filters): static
    {
        $this->props['filters'] = array_filter($filters, fn($value) => $value !== null);
        return $this;
    }
    
    /**
     * Add meta information
     */
    public function withMeta(array $meta): static
    {
        $this->props['meta'] = $meta;
        return $this;
    }
    
    /**
     * Add options for forms
     */
    public function withOptions(array $options): static
    {
        $this->props['options'] = $options;
        return $this;
    }
    
    /**
     * Add default values for forms
     */
    public function withDefaults(array $defaults): static
    {
        $this->props['defaults'] = $defaults;
        return $this;
    }
    
    /**
     * Add lazy-loaded props
     */
    public function lazy(array $props): static
    {
        foreach ($props as $key => $value) {
            $this->lazyProps[$key] = Inertia::lazy($value);
        }
        return $this;
    }
    
    /**
     * Add a single lazy prop
     */
    public function lazyProp(string $key, callable $callback): static
    {
        $this->lazyProps[$key] = Inertia::lazy($callback);
        return $this;
    }
    
    /**
     * Add props that should always be included
     */
    public function always(array $props): static
    {
        foreach ($props as $key => $value) {
            $this->alwaysProps[$key] = Inertia::always($value);
        }
        return $this;
    }
    
    /**
     * Conditionally add props
     */
    public function when(bool $condition, callable $callback): static
    {
        if ($condition) {
            $callback($this);
        }
        return $this;
    }
    
    /**
     * Add props only if not null
     */
    public function whenNotNull(string $key, mixed $value): static
    {
        if ($value !== null) {
            $this->props[$key] = $value;
        }
        return $this;
    }
    
    /**
     * Add props only if not empty
     */
    public function whenNotEmpty(string $key, mixed $value): static
    {
        if (!empty($value)) {
            $this->props[$key] = $value;
        }
        return $this;
    }
    
    /**
     * Transform and add validation errors
     */
    public function withErrors($errors = null): static
    {
        if ($errors) {
            $this->props['errors'] = $errors;
        }
        return $this;
    }
    
    /**
     * Add flash messages
     */
    public function withFlash(array $flash): static
    {
        foreach ($flash as $key => $message) {
            session()->flash($key, $message);
        }
        return $this;
    }
    
    /**
     * Add success message
     */
    public function withSuccess(string $message): static
    {
        session()->flash('success', $message);
        return $this;
    }
    
    /**
     * Add error message
     */
    public function withError(string $message): static
    {
        session()->flash('error', $message);
        return $this;
    }
    
    /**
     * Check payload size and warn if too large
     */
    private function checkPayloadSize(): void
    {
        $payload = array_merge($this->props, $this->lazyProps, $this->alwaysProps);
        $size = strlen(json_encode($payload));
        $sizeKb = round($size / 1024, 2);
        
        if ($sizeKb > 100) {
            logger()->warning("Large Inertia payload detected", [
                'component' => $this->component,
                'size_kb' => $sizeKb,
                'props' => array_keys($payload),
            ]);
        }
    }
    
    /**
     * Render the Inertia response
     */
    public function render(): Response
    {
        $allProps = array_merge($this->props, $this->lazyProps, $this->alwaysProps);
        
        // Check payload size in development
        if (app()->environment('local', 'development')) {
            $this->checkPayloadSize();
        }
        
        return Inertia::render($this->component, $allProps);
    }
    
    /**
     * Convert to array (for testing)
     */
    public function toArray(): array
    {
        return [
            'component' => $this->component,
            'props' => array_merge($this->props, $this->lazyProps, $this->alwaysProps),
        ];
    }
}