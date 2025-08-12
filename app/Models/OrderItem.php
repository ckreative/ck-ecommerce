<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class OrderItem extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'order_id',
        'product_id',
        'design_id',
        'quantity',
        'price',
        'total',
        'commission_amount'
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'total' => 'decimal:2',
        'commission_amount' => 'decimal:2'
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($item) {
            $item->calculateLineTotal();
            $item->calculateCommission();
        });

        static::updating(function ($item) {
            $item->calculateLineTotal();
            $item->calculateCommission();
        });
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function design(): BelongsTo
    {
        return $this->belongsTo(Design::class);
    }

    public function calculateLineTotal(): void
    {
        $this->line_total = ($this->price * $this->quantity) 
            - $this->discount_amount 
            + $this->tax_amount;
    }

    public function calculateCommission(): void
    {
        if (!$this->design_id) {
            $this->commission_rate = 0;
            $this->commission_amount = 0;
            return;
        }

        $design = $this->design;
        if (!$design) {
            return;
        }

        $productDesign = $design->products()
            ->where('product_id', $this->product_id)
            ->first();

        if ($productDesign && $productDesign->pivot->commission_type !== 'inherit') {
            $commissionType = $productDesign->pivot->commission_type;
            $commissionPercentage = $productDesign->pivot->commission_percentage ?? $design->commission_percentage;
            $flatFee = $productDesign->pivot->flat_fee ?? $design->flat_fee;
        } else {
            $commissionType = $design->commission_type;
            $commissionPercentage = $design->commission_percentage;
            $flatFee = $design->flat_fee;
        }

        $this->commission_rate = $commissionPercentage;
        $commission = 0;

        if ($commissionType === 'percentage' || $commissionType === 'both') {
            $commission += $this->line_total * ($commissionPercentage / 100);
        }

        if ($commissionType === 'flat' || $commissionType === 'both') {
            $commission += $flatFee * $this->quantity;
        }

        $this->commission_amount = $commission;
    }

    public function fulfill(): bool
    {
        if ($this->fulfillment_status === 'fulfilled') {
            return false;
        }

        $this->fulfillment_status = 'fulfilled';
        $this->fulfilled_at = now();
        
        return $this->save();
    }

    public function approveCommission(): bool
    {
        if ($this->commission_status !== 'pending') {
            return false;
        }

        $this->commission_status = 'approved';
        
        if ($this->design) {
            $this->design->updateEarnings();
        }
        
        return $this->save();
    }

    public function payCommission(): bool
    {
        if ($this->commission_status !== 'approved') {
            return false;
        }

        $this->commission_status = 'paid';
        
        if ($this->design) {
            $this->design->updateEarnings();
        }
        
        return $this->save();
    }

    public function scopeWithCommission($query)
    {
        return $query->where('commission_amount', '>', 0);
    }

    public function scopePendingCommission($query)
    {
        return $query->where('commission_status', 'pending')
            ->where('commission_amount', '>', 0);
    }

    public function scopeUnfulfilled($query)
    {
        return $query->where('fulfillment_status', 'unfulfilled');
    }
}