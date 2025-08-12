<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class Order extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'customer_id',
        'status',
        'reviewed_at',
        'total',
        'subtotal',
        'tax',
        'shipping'
    ];

    protected $casts = [
        'total' => 'decimal:2',
        'subtotal' => 'decimal:2',
        'tax' => 'decimal:2',
        'shipping' => 'decimal:2',
        'reviewed_at' => 'datetime'
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($order) {
            if (!$order->order_number) {
                $order->order_number = static::generateOrderNumber();
            }
        });

        static::saved(function ($order) {
            $order->calculateCommission();
        });
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public static function generateOrderNumber(): string
    {
        $prefix = 'ORD';
        $timestamp = now()->format('Ymd');
        $random = strtoupper(substr(uniqid(), -4));
        
        return "{$prefix}-{$timestamp}-{$random}";
    }

    public function markAsReviewed($userId = null): bool
    {
        $this->reviewed_at = now();
        $this->reviewed_by = $userId ?? auth()->id();
        
        if ($this->status === 'pending') {
            $this->status = 'processing';
        }
        
        return $this->save();
    }

    public function markAsShipped($trackingNumber = null): bool
    {
        $this->shipped_at = now();
        $this->tracking_number = $trackingNumber;
        $this->status = 'shipped';
        $this->fulfillment_status = 'fulfilled';
        
        return $this->save();
    }

    public function markAsDelivered(): bool
    {
        $this->delivered_at = now();
        $this->status = 'delivered';
        
        return $this->save();
    }

    public function cancel($reason = null): bool
    {
        $this->cancelled_at = now();
        $this->status = 'cancelled';
        
        if ($reason) {
            $notes = $this->admin_notes ?? [];
            $notes[] = ['type' => 'cancellation', 'reason' => $reason, 'timestamp' => now()];
            $this->admin_notes = $notes;
        }
        
        $this->items()->update(['commission_status' => 'cancelled']);
        
        return $this->save();
    }

    public function calculateCommission(): void
    {
        $totalCommission = 0;
        
        foreach ($this->items as $item) {
            if ($item->design_id && $item->commission_rate) {
                $itemCommission = $item->line_total * ($item->commission_rate / 100);
                $item->commission_amount = $itemCommission;
                $item->save();
                
                $totalCommission += $itemCommission;
            }
        }
        
        $this->commission_amount = $totalCommission;
        $this->saveQuietly();
    }

    public function calculateTotals(): void
    {
        $this->subtotal = $this->items->sum('line_total');
        $this->total_amount = $this->subtotal 
            + $this->tax_amount 
            + $this->shipping_amount 
            - $this->discount_amount;
        
        $this->save();
    }

    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeProcessing($query)
    {
        return $query->where('status', 'processing');
    }

    public function scopePaid($query)
    {
        return $query->where('payment_status', 'paid');
    }

    public function scopeUnreviewed($query)
    {
        return $query->whereNull('reviewed_at');
    }

    public function scopeWithCommission($query)
    {
        return $query->where('commission_amount', '>', 0);
    }

    public function getCommissionDetailsAttribute(): array
    {
        return $this->items()
            ->with('design', 'design.designer')
            ->where('commission_amount', '>', 0)
            ->get()
            ->map(function ($item) {
                return [
                    'product' => $item->product_name,
                    'design' => $item->design?->name,
                    'designer' => $item->design?->designer?->name,
                    'commission_rate' => $item->commission_rate,
                    'commission_amount' => $item->commission_amount,
                    'status' => $item->commission_status
                ];
            })
            ->toArray();
    }
}