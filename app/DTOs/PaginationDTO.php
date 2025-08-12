<?php

namespace App\DTOs;

use Illuminate\Pagination\LengthAwarePaginator;

class PaginationDTO extends BaseDTO
{
    public function __construct(
        public readonly array $data,
        public readonly array $meta,
        public readonly array $links,
    ) {}
    
    /**
     * Create DTO from paginator with transformer
     */
    public static function fromPaginator(LengthAwarePaginator $paginator, string $dtoClass): static
    {
        return new static(
            data: $dtoClass::collection($paginator->items()),
            meta: [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'perPage' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            links: [
                'first' => $paginator->url(1),
                'last' => $paginator->url($paginator->lastPage()),
                'prev' => $paginator->previousPageUrl(),
                'next' => $paginator->nextPageUrl(),
                'path' => $paginator->path(),
            ],
        );
    }
    
    /**
     * Create DTO from Laravel paginator (compatibility)
     */
    public static function fromModel($paginator): static
    {
        if (!$paginator instanceof LengthAwarePaginator) {
            throw new \InvalidArgumentException('Invalid paginator instance');
        }
        
        // Try to detect the model type from the first item
        $items = $paginator->items();
        if (empty($items)) {
            return new static(
                data: [],
                meta: [
                    'currentPage' => 1,
                    'lastPage' => 1,
                    'perPage' => $paginator->perPage(),
                    'total' => 0,
                    'from' => null,
                    'to' => null,
                ],
                links: [
                    'first' => null,
                    'last' => null,
                    'prev' => null,
                    'next' => null,
                    'path' => $paginator->path(),
                ],
            );
        }
        
        // Detect DTO class based on model type
        $firstItem = reset($items);
        $dtoClass = match (true) {
            $firstItem instanceof \App\Models\Organization => OrganizationDTO::class,
            $firstItem instanceof \App\Models\Shop => ShopDTO::class,
            $firstItem instanceof \App\Models\User => UserDTO::class,
            default => throw new \InvalidArgumentException('Unknown model type for pagination'),
        };
        
        return self::fromPaginator($paginator, $dtoClass);
    }
}