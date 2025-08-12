<?php

namespace App\Http\Resources\Design;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class DesignResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'status' => $this->status,
            'license_type' => $this->license_type,
            
            // File information
            'file_path' => $this->file_path,
            'file_url' => $this->when(
                $this->file_path,
                fn() => Storage::url($this->file_path)
            ),
            'file_type' => $this->file_type,
            'file_size' => $this->file_size,
            'file_size_formatted' => $this->when(
                $this->file_size,
                fn() => $this->formatFileSize($this->file_size)
            ),
            'mime_type' => $this->mime_type,
            'thumbnail_path' => $this->thumbnail_path,
            'thumbnail_url' => $this->when(
                $this->thumbnail_path,
                fn() => Storage::url($this->thumbnail_path)
            ),
            
            // Design properties
            'dimensions' => $this->dimensions,
            'colors' => $this->colors,
            'tags' => $this->tags,
            'metadata' => $this->metadata,
            'settings' => $this->settings,
            
            // Commission information
            'commission_percentage' => $this->commission_percentage,
            'flat_fee' => $this->flat_fee,
            'commission_type' => $this->commission_type,
            
            // Usage and earnings
            'usage_count' => $this->usage_count,
            'total_earnings' => $this->total_earnings,
            'pending_earnings' => $this->pending_earnings,
            'paid_earnings' => $this->paid_earnings,
            
            // Approval information
            'approved_at' => $this->approved_at?->toISOString(),
            'rejection_reason' => $this->when(
                $this->status === 'rejected',
                $this->rejection_reason
            ),
            'archived_at' => $this->archived_at?->toISOString(),
            
            // Timestamps
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            
            // Relationships
            'designer' => $this->when(
                $this->relationLoaded('designer') && $this->designer,
                fn() => [
                    'id' => $this->designer->id,
                    'name' => $this->designer->name,
                    'email' => $this->designer->email,
                ]
            ),
            'organization' => $this->when(
                $this->relationLoaded('organization') && $this->organization,
                fn() => [
                    'id' => $this->organization->id,
                    'name' => $this->organization->name,
                ]
            ),
            'approved_by' => $this->when(
                $this->relationLoaded('approvedBy') && $this->approvedBy,
                fn() => [
                    'id' => $this->approvedBy->id,
                    'name' => $this->approvedBy->name,
                ]
            ),
            'products' => $this->when(
                $this->relationLoaded('products'),
                function () {
                    return $this->products->map(function ($product) {
                        return [
                            'id' => $product->id,
                            'name' => $product->name,
                            'sku' => $product->sku,
                            'status' => $product->status,
                            'commission_percentage' => $product->pivot?->commission_percentage,
                            'flat_fee' => $product->pivot?->flat_fee,
                            'commission_type' => $product->pivot?->commission_type,
                            'is_primary' => $product->pivot?->is_primary ?? false,
                            'position' => $product->pivot?->position,
                            'placement' => $product->pivot?->placement,
                            'customization_options' => $product->pivot?->customization_options,
                            'associated_at' => $product->pivot?->associated_at,
                            'associated_by' => $product->pivot?->associated_by,
                        ];
                    });
                }
            ),
            
            // Computed attributes
            'can_edit' => $this->canEdit(),
            'can_delete' => $this->canDelete(),
            'is_editable' => $this->isEditable(),
            'status_color' => $this->getStatusColor(),
            'license_display' => $this->getLicenseDisplay(),
            'earnings_summary' => $this->getEarningsSummary(),
        ];
    }

    /**
     * Check if the current user can edit this design.
     */
    protected function canEdit(): bool
    {
        $user = auth()->user();
        
        if (!$user) {
            return false;
        }

        if ($user->isSuperAdmin()) {
            return true;
        }

        if ($user->hasPermission('designs.manage_all')) {
            return true;
        }

        return $user->hasPermission('designs.manage_own') && 
               $this->designer_id === $user->id &&
               $this->isEditable();
    }

    /**
     * Check if the current user can delete this design.
     */
    protected function canDelete(): bool
    {
        return $this->canEdit() && $this->canBeDeleted();
    }

    /**
     * Get status color for UI display.
     */
    protected function getStatusColor(): string
    {
        return match ($this->status) {
            'draft' => 'gray',
            'pending_approval' => 'yellow',
            'approved' => 'green',
            'rejected' => 'red',
            'archived' => 'gray',
            default => 'gray',
        };
    }

    /**
     * Get license type display name.
     */
    protected function getLicenseDisplay(): string
    {
        return match ($this->license_type) {
            'exclusive' => 'Exclusive License',
            'non_exclusive' => 'Non-Exclusive License',
            'royalty_free' => 'Royalty-Free License',
            default => ucfirst(str_replace('_', ' ', $this->license_type)),
        };
    }

    /**
     * Get earnings summary.
     */
    protected function getEarningsSummary(): array
    {
        return [
            'total' => [
                'amount' => $this->total_earnings ?? 0,
                'formatted' => '$' . number_format($this->total_earnings ?? 0, 2),
            ],
            'pending' => [
                'amount' => $this->pending_earnings ?? 0,
                'formatted' => '$' . number_format($this->pending_earnings ?? 0, 2),
            ],
            'paid' => [
                'amount' => $this->paid_earnings ?? 0,
                'formatted' => '$' . number_format($this->paid_earnings ?? 0, 2),
            ],
            'usage_count' => $this->usage_count ?? 0,
        ];
    }

    /**
     * Format file size in human-readable format.
     */
    protected function formatFileSize(int $sizeInBytes): string
    {
        $units = ['B', 'KB', 'MB', 'GB'];
        $size = $sizeInBytes;
        $unitIndex = 0;

        while ($size >= 1024 && $unitIndex < count($units) - 1) {
            $size /= 1024;
            $unitIndex++;
        }

        return number_format($size, $unitIndex > 0 ? 2 : 0) . ' ' . $units[$unitIndex];
    }

    /**
     * Additional resource data that may be needed.
     */
    public function with(Request $request): array
    {
        return [
            'meta' => [
                'resource_type' => 'design',
                'version' => '1.0',
            ],
        ];
    }
}