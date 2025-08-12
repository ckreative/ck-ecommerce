<?php

namespace App\Services;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

abstract class BaseService
{
    /**
     * Validation errors
     */
    protected array $errors = [];

    /**
     * Success messages
     */
    protected array $messages = [];

    /**
     * Add an error message
     */
    protected function addError(string $key, string $message): void
    {
        $this->errors[$key][] = $message;
    }

    /**
     * Set errors (replaces all existing errors)
     */
    protected function setErrors(array $errors): void
    {
        $this->errors = $errors;
    }

    /**
     * Check if there are any errors
     */
    public function hasErrors(): bool
    {
        return !empty($this->errors);
    }

    /**
     * Get all errors
     */
    public function getErrors(): array
    {
        return $this->errors;
    }

    /**
     * Get errors for a specific key
     */
    public function getError(string $key): array
    {
        return $this->errors[$key] ?? [];
    }

    /**
     * Get first error message
     */
    public function getFirstError(): ?string
    {
        if (empty($this->errors)) {
            return null;
        }

        $firstKey = array_key_first($this->errors);
        $errors = $this->errors[$firstKey];
        
        return is_array($errors) ? $errors[0] : $errors;
    }

    /**
     * Clear all errors
     */
    protected function clearErrors(): void
    {
        $this->errors = [];
    }

    /**
     * Add a success message
     */
    protected function addMessage(string $message): void
    {
        $this->messages[] = $message;
    }

    /**
     * Get all messages
     */
    public function getMessages(): array
    {
        return $this->messages;
    }

    /**
     * Clear all messages
     */
    protected function clearMessages(): void
    {
        $this->messages = [];
    }

    /**
     * Clear both errors and messages
     */
    protected function clearFeedback(): void
    {
        $this->clearErrors();
        $this->clearMessages();
    }

    /**
     * Validate data against rules
     */
    protected function validateData(array $data, array $rules, array $messages = []): bool
    {
        $validator = Validator::make($data, $rules, $messages);
        
        if ($validator->fails()) {
            $this->setErrors($validator->errors()->toArray());
            return false;
        }
        
        return true;
    }

    /**
     * Validate data and throw exception on failure
     */
    protected function validateOrFail(array $data, array $rules, array $messages = []): array
    {
        $validator = Validator::make($data, $rules, $messages);
        
        if ($validator->fails()) {
            throw new ValidationException($validator);
        }
        
        return $validator->validated();
    }

    /**
     * Execute a callable within a database transaction
     */
    protected function transaction(callable $callback): mixed
    {
        return \DB::transaction($callback);
    }

    /**
     * Log an activity
     */
    protected function logActivity(string $description, ?Model $subject = null, array $properties = []): void
    {
        if (function_exists('activity')) {
            $activity = activity()->log($description);
            
            if ($subject) {
                $activity->performedOn($subject);
            }
            
            if (!empty($properties)) {
                $activity->withProperties($properties);
            }
        }
    }

    /**
     * Cache a value
     */
    protected function cache(string $key, callable $callback, ?int $ttl = null): mixed
    {
        $ttl = $ttl ?? config('cache.default_ttl', 3600);
        
        return \Cache::remember($key, $ttl, $callback);
    }

    /**
     * Clear cache by key or pattern
     */
    protected function clearCache(string $key): bool
    {
        return \Cache::forget($key);
    }

    /**
     * Check if user has permission
     */
    protected function authorize(string $ability, mixed $arguments = null): bool
    {
        if (auth()->check()) {
            return auth()->user()->can($ability, $arguments);
        }
        
        return false;
    }

    /**
     * Get authenticated user
     */
    protected function user(): ?\App\Models\User
    {
        return auth()->user();
    }

    /**
     * Check if user is authenticated
     */
    protected function isAuthenticated(): bool
    {
        return auth()->check();
    }

    /**
     * Format currency amount
     */
    protected function formatCurrency(float $amount, string $currency = 'USD'): string
    {
        return number_format($amount, 2) . ' ' . $currency;
    }

    /**
     * Generate a unique slug
     */
    protected function generateSlug(string $text, string $model, string $field = 'slug', ?string $excludeId = null): string
    {
        $slug = \Str::slug($text);
        $originalSlug = $slug;
        $count = 0;
        
        while ($this->slugExists($slug, $model, $field, $excludeId)) {
            $count++;
            $slug = $originalSlug . '-' . $count;
        }
        
        return $slug;
    }

    /**
     * Check if slug exists
     */
    private function slugExists(string $slug, string $model, string $field, ?string $excludeId): bool
    {
        $query = $model::where($field, $slug);
        
        if ($excludeId) {
            $query->where('id', '!=', $excludeId);
        }
        
        return $query->exists();
    }

    /**
     * Sanitize input data
     */
    protected function sanitize(array $data): array
    {
        return collect($data)->map(function ($value) {
            if (is_string($value)) {
                return strip_tags(trim($value));
            }
            return $value;
        })->toArray();
    }

    /**
     * Check rate limit
     */
    protected function checkRateLimit(string $key, int $maxAttempts = 60, int $decayMinutes = 1): bool
    {
        $limiter = \RateLimiter::attempt(
            $key,
            $maxAttempts,
            function() {
                return true;
            },
            $decayMinutes * 60
        );
        
        if (!$limiter) {
            $this->addError('rate_limit', 'Too many attempts. Please try again later.');
            return false;
        }
        
        return true;
    }

    /**
     * Send notification
     */
    protected function notify(mixed $notifiable, mixed $notification): void
    {
        if (method_exists($notifiable, 'notify')) {
            $notifiable->notify($notification);
        }
    }

    /**
     * Dispatch job
     */
    protected function dispatch(mixed $job): void
    {
        dispatch($job);
    }

    /**
     * Dispatch job to queue
     */
    protected function queue(mixed $job, string $queue = 'default'): void
    {
        dispatch($job)->onQueue($queue);
    }
}