<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Response as InertiaResponse;

class OptimizeInertiaPayload
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return mixed
     */
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);
        
        // Only process Inertia responses
        if (!$response instanceof \Illuminate\Http\Response || 
            !$response->headers->has('X-Inertia')) {
            return $response;
        }
        
        // Get the response data
        $data = json_decode($response->getContent(), true);
        
        if (!$data || !isset($data['props'])) {
            return $response;
        }
        
        // Optimize props
        $data['props'] = $this->optimizeProps($data['props']);
        
        // Add performance headers
        $payloadSize = strlen(json_encode($data['props']));
        $response->headers->set('X-Inertia-Payload-Size', $payloadSize);
        $response->headers->set('X-Inertia-Payload-Size-KB', round($payloadSize / 1024, 2));
        
        // Log large payloads in development
        if (app()->environment('local', 'development') && $payloadSize > 102400) { // > 100KB
            logger()->warning('Large Inertia payload detected', [
                'url' => $request->url(),
                'component' => $data['component'] ?? 'unknown',
                'size_kb' => round($payloadSize / 1024, 2),
                'props' => array_keys($data['props']),
            ]);
        }
        
        // Set optimized content
        $response->setContent(json_encode($data));
        
        // Add cache headers for GET requests
        if ($request->isMethod('GET') && !$request->hasSession()) {
            $response->headers->set('Cache-Control', 'private, max-age=300'); // 5 minutes
        }
        
        return $response;
    }
    
    /**
     * Optimize props by removing unnecessary data
     */
    protected function optimizeProps(array $props): array
    {
        return $this->recursiveOptimize($props);
    }
    
    /**
     * Recursively optimize data
     */
    protected function recursiveOptimize($data, int $depth = 0)
    {
        // Prevent infinite recursion
        if ($depth > 10) {
            return $data;
        }
        
        if (!is_array($data)) {
            return $this->optimizeValue($data);
        }
        
        $optimized = [];
        
        foreach ($data as $key => $value) {
            // Skip null values
            if ($value === null && !$this->shouldKeepNull($key)) {
                continue;
            }
            
            // Skip empty arrays
            if (is_array($value) && empty($value) && !$this->shouldKeepEmpty($key)) {
                continue;
            }
            
            // Skip debug data in production
            if (app()->environment('production') && $this->isDebugKey($key)) {
                continue;
            }
            
            // Optimize nested data
            if (is_array($value)) {
                $optimized[$key] = $this->recursiveOptimize($value, $depth + 1);
            } else {
                $optimized[$key] = $this->optimizeValue($value);
            }
        }
        
        return $optimized;
    }
    
    /**
     * Optimize individual values
     */
    protected function optimizeValue($value)
    {
        // Convert DateTime objects to ISO strings
        if ($value instanceof \DateTimeInterface) {
            return $value->format('c');
        }
        
        // Convert Carbon instances to ISO strings
        if ($value instanceof \Carbon\Carbon) {
            return $value->toISOString();
        }
        
        // Remove Eloquent model instances (should use DTOs)
        if ($value instanceof \Illuminate\Database\Eloquent\Model) {
            logger()->warning('Eloquent model detected in Inertia props', [
                'model' => get_class($value),
            ]);
            return $value->toArray();
        }
        
        // Remove closures
        if ($value instanceof \Closure) {
            logger()->error('Closure detected in Inertia props - removing');
            return null;
        }
        
        // Handle objects that should be arrays
        if (is_object($value)) {
            if (method_exists($value, 'toArray')) {
                return $value->toArray();
            }
            if (method_exists($value, 'jsonSerialize')) {
                return $value->jsonSerialize();
            }
            // Convert to array if possible
            return (array) $value;
        }
        
        return $value;
    }
    
    /**
     * Check if a key should keep null value
     */
    protected function shouldKeepNull(string $key): bool
    {
        // Keys that should keep null values
        $keepNullKeys = [
            'id',
            'user',
            'auth',
            'errors',
            'flash',
        ];
        
        return in_array($key, $keepNullKeys);
    }
    
    /**
     * Check if a key should keep empty array
     */
    protected function shouldKeepEmpty(string $key): bool
    {
        // Keys that should keep empty arrays
        $keepEmptyKeys = [
            'data',
            'errors',
            'items',
            'options',
            'permissions',
        ];
        
        return in_array($key, $keepEmptyKeys);
    }
    
    /**
     * Check if a key is debug data
     */
    protected function isDebugKey(string $key): bool
    {
        $debugKeys = [
            'debug',
            'query',
            'queries',
            'sql',
            'bindings',
            'time',
            'memory',
            'trace',
            'stack',
        ];
        
        return in_array(strtolower($key), $debugKeys);
    }
}