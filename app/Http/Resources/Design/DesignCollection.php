<?php

namespace App\Http\Resources\Design;

use App\Http\Resources\BaseResourceCollection;

class DesignCollection extends BaseResourceCollection
{
    /**
     * The resource that this resource collects.
     *
     * @var string
     */
    public $collects = DesignResource::class;

    /**
     * Transform the resource collection into an array.
     */
    public function toArray($request): array
    {
        return [
            'data' => $this->collection,
            'meta' => [
                'total' => $this->when($this->isPaginated(), $this->total()),
                'per_page' => $this->when($this->isPaginated(), $this->perPage()),
                'current_page' => $this->when($this->isPaginated(), $this->currentPage()),
                'last_page' => $this->when($this->isPaginated(), $this->lastPage()),
                'from' => $this->when($this->isPaginated(), $this->firstItem()),
                'to' => $this->when($this->isPaginated(), $this->lastItem()),
                'path' => $this->when($this->isPaginated(), $this->path()),
                'resource_type' => 'design_collection',
                'version' => '1.0',
                'count' => $this->collection->count(),
            ],
            'links' => $this->when($this->isPaginated(), [
                'first' => $this->url(1),
                'last' => $this->url($this->lastPage()),
                'prev' => $this->previousPageUrl(),
                'next' => $this->nextPageUrl(),
                'self' => $this->url($this->currentPage()),
            ]),
            'statistics' => $this->when(
                $request->get('include_stats', false),
                fn() => $this->getDesignStatistics()
            ),
            'filters' => $this->when(
                $request->get('include_filters', false),
                fn() => $this->getAvailableFilters()
            ),
        ];
    }

    /**
     * Get statistics for the design collection.
     */
    protected function getDesignStatistics(): array
    {
        $stats = [
            'total_designs' => $this->collection->count(),
            'status' => [],
            'license_types' => [],
            'designers' => [],
            'earnings' => [
                'total' => 0,
                'pending' => 0,
                'paid' => 0,
            ],
            'usage' => [
                'total_usage' => 0,
                'used_designs' => 0,
                'unused_designs' => 0,
            ],
            'file_types' => [],
            'commission_types' => [],
        ];

        foreach ($this->collection as $design) {
            $resource = $design->resource;

            // Status distribution
            $status = $resource->status ?? 'unknown';
            $stats['status'][$status] = ($stats['status'][$status] ?? 0) + 1;

            // License type distribution
            $licenseType = $resource->license_type ?? 'unknown';
            $stats['license_types'][$licenseType] = ($stats['license_types'][$licenseType] ?? 0) + 1;

            // Designer distribution
            if ($resource->relationLoaded('designer') && $resource->designer) {
                $designerId = $resource->designer->id;
                $designerName = $resource->designer->name;
                
                if (!isset($stats['designers'][$designerId])) {
                    $stats['designers'][$designerId] = [
                        'name' => $designerName,
                        'count' => 0,
                        'earnings' => 0,
                    ];
                }
                $stats['designers'][$designerId]['count']++;
                $stats['designers'][$designerId]['earnings'] += $resource->total_earnings ?? 0;
            }

            // Earnings
            $stats['earnings']['total'] += $resource->total_earnings ?? 0;
            $stats['earnings']['pending'] += $resource->pending_earnings ?? 0;
            $stats['earnings']['paid'] += $resource->paid_earnings ?? 0;

            // Usage
            $usageCount = $resource->usage_count ?? 0;
            $stats['usage']['total_usage'] += $usageCount;
            if ($usageCount > 0) {
                $stats['usage']['used_designs']++;
            } else {
                $stats['usage']['unused_designs']++;
            }

            // File types
            $fileType = $resource->file_type ?? 'unknown';
            $stats['file_types'][$fileType] = ($stats['file_types'][$fileType] ?? 0) + 1;

            // Commission types
            $commissionType = $resource->commission_type ?? 'unknown';
            $stats['commission_types'][$commissionType] = ($stats['commission_types'][$commissionType] ?? 0) + 1;
        }

        // Format earnings
        foreach (['total', 'pending', 'paid'] as $key) {
            $stats['earnings'][$key . '_formatted'] = '$' . number_format($stats['earnings'][$key], 2);
        }

        return $stats;
    }

    /**
     * Get available filters based on the collection data.
     */
    protected function getAvailableFilters(): array
    {
        $filters = [
            'status' => [],
            'license_types' => [],
            'designers' => [],
            'file_types' => [],
            'commission_types' => [],
        ];

        foreach ($this->collection as $design) {
            $resource = $design->resource;

            // Status options
            if ($resource->status && !in_array($resource->status, $filters['status'])) {
                $filters['status'][] = [
                    'value' => $resource->status,
                    'label' => ucfirst(str_replace('_', ' ', $resource->status)),
                ];
            }

            // License type options
            if ($resource->license_type && !in_array($resource->license_type, array_column($filters['license_types'], 'value'))) {
                $filters['license_types'][] = [
                    'value' => $resource->license_type,
                    'label' => match ($resource->license_type) {
                        'exclusive' => 'Exclusive License',
                        'non_exclusive' => 'Non-Exclusive License',
                        'royalty_free' => 'Royalty-Free License',
                        default => ucfirst(str_replace('_', ' ', $resource->license_type)),
                    },
                ];
            }

            // Designer options
            if ($resource->relationLoaded('designer') && $resource->designer) {
                $designerId = $resource->designer->id;
                $designerExists = collect($filters['designers'])->contains('value', $designerId);
                
                if (!$designerExists) {
                    $filters['designers'][] = [
                        'value' => $designerId,
                        'label' => $resource->designer->name,
                    ];
                }
            }

            // File type options
            if ($resource->file_type && !in_array($resource->file_type, array_column($filters['file_types'], 'value'))) {
                $filters['file_types'][] = [
                    'value' => $resource->file_type,
                    'label' => strtoupper($resource->file_type),
                ];
            }

            // Commission type options
            if ($resource->commission_type && !in_array($resource->commission_type, array_column($filters['commission_types'], 'value'))) {
                $filters['commission_types'][] = [
                    'value' => $resource->commission_type,
                    'label' => ucfirst(str_replace('_', ' ', $resource->commission_type)),
                ];
            }
        }

        return $filters;
    }

    /**
     * Check if the collection is paginated.
     */
    protected function isPaginated(): bool
    {
        return method_exists($this->resource, 'total');
    }
}