<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class Design extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'organization_id',
        'designer_id',
        'name',
        'description',
        'file_path',
        'file_type',
        'file_size',
        'mime_type',
        'thumbnail_path',
        'dimensions',
        'colors',
        'commission_percentage',
        'flat_fee',
        'commission_type',
        'status',
        'license_type',
        'usage_count',
        'total_earnings',
        'pending_earnings',
        'paid_earnings',
        'tags',
        'metadata',
        'settings',
        'approved_at',
        'approved_by',
        'rejection_reason',
        'archived_at',
        'archived_by'
    ];

    protected $casts = [
        'dimensions' => 'array',
        'colors' => 'array',
        'tags' => 'array',
        'metadata' => 'array',
        'settings' => 'array',
        'commission_percentage' => 'decimal:2',
        'flat_fee' => 'decimal:2',
        'total_earnings' => 'decimal:2',
        'pending_earnings' => 'decimal:2',
        'paid_earnings' => 'decimal:2',
        'file_size' => 'integer',
        'usage_count' => 'integer',
        'approved_at' => 'datetime',
        'archived_at' => 'datetime'
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function designer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'designer_id');
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function archivedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'archived_by');
    }

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'product_designs')
            ->withPivot('commission_percentage', 'flat_fee', 'commission_type', 'is_primary', 'position', 'placement', 'customization_options', 'associated_at', 'associated_by')
            ->withTimestamps();
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function submitForApproval(): bool
    {
        if ($this->status !== 'draft') {
            return false;
        }

        $this->status = 'pending_approval';
        return $this->save();
    }

    public function approve($userId = null): bool
    {
        if ($this->status !== 'pending_approval') {
            return false;
        }

        $this->status = 'approved';
        $this->approved_at = now();
        $this->approved_by = $userId ?? auth()->id();
        $this->rejection_reason = null;
        
        return $this->save();
    }

    public function reject($reason, $userId = null): bool
    {
        if ($this->status !== 'pending_approval') {
            return false;
        }

        $this->status = 'rejected';
        $this->rejection_reason = $reason;
        $this->approved_at = null;
        $this->approved_by = $userId ?? auth()->id();
        
        return $this->save();
    }

    public function archive($userId = null): bool
    {
        $this->status = 'archived';
        $this->archived_at = now();
        $this->archived_by = $userId ?? auth()->id();
        
        return $this->save();
    }

    public function restore(): bool
    {
        if ($this->status !== 'archived') {
            return false;
        }

        $this->status = 'approved';
        $this->archived_at = null;
        $this->archived_by = null;
        
        return $this->save();
    }

    public function calculateCommission($amount): float
    {
        $commission = 0;

        if ($this->commission_type === 'percentage' || $this->commission_type === 'both') {
            $commission += $amount * ($this->commission_percentage / 100);
        }

        if ($this->commission_type === 'flat' || $this->commission_type === 'both') {
            $commission += $this->flat_fee ?? 0;
        }

        return $commission;
    }

    public function updateEarnings(): void
    {
        $items = $this->orderItems()
            ->whereHas('order', function ($query) {
                $query->whereNotIn('status', ['cancelled', 'refunded']);
            });

        $this->total_earnings = $items->sum('commission_amount');
        
        $this->pending_earnings = $items
            ->where('commission_status', 'pending')
            ->sum('commission_amount');
        
        $this->paid_earnings = $items
            ->where('commission_status', 'paid')
            ->sum('commission_amount');
        
        $this->usage_count = $items->count();
        
        $this->save();
    }

    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    public function scopePendingApproval($query)
    {
        return $query->where('status', 'pending_approval');
    }

    public function scopeDraft($query)
    {
        return $query->where('status', 'draft');
    }

    public function scopeArchived($query)
    {
        return $query->where('status', 'archived');
    }

    public function scopeByDesigner($query, $designerId)
    {
        return $query->where('designer_id', $designerId);
    }

    public function scopeWithEarnings($query)
    {
        return $query->where('total_earnings', '>', 0);
    }

    public function isEditable(): bool
    {
        return in_array($this->status, ['draft', 'rejected']);
    }

    public function canBeDeleted(): bool
    {
        return $this->status === 'draft' && $this->usage_count === 0;
    }
}