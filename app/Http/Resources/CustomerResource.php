<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array|\Illuminate\Contracts\Support\Arrayable|\JsonSerializable
     */
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'date_of_birth' => $this->date_of_birth?->format('Y-m-d'),
            'age' => $this->date_of_birth ? now()->diffInYears($this->date_of_birth) : null,
            'gender' => $this->gender,
            'address' => $this->address,
            'notes' => $this->notes,
            'tags' => $this->tags ?? [],
            'marketing_consent' => (bool) $this->marketing_consent,
            'sms_consent' => (bool) $this->sms_consent,
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'is_verified' => !is_null($this->email_verified_at),
            'created_at' => $this->created_at->toISOString(),
            'updated_at' => $this->updated_at->toISOString(),
            
            // Purchase history and statistics
            'purchase_history' => $this->getPurchaseHistory(),
            'orders_count' => $this->orders_count ?? $this->orders()->count(),
            'total_spent' => $this->getTotalSpent(),
            'average_order_value' => $this->getAverageOrderValue(),
            'last_order_date' => $this->getLastOrderDate(),
            'lifetime_value' => $this->getLifetimeValue(),
            'purchase_frequency' => $this->getPurchaseFrequency(),
            'customer_segment' => $this->getCustomerSegment(),
            'recent_orders' => OrderResource::collection($this->whenLoaded('orders')),
        ];
    }

    /**
     * Get customer's purchase history summary.
     */
    protected function getPurchaseHistory(): array
    {
        if (!$this->relationLoaded('orders')) {
            return [];
        }

        $orders = $this->orders;
        
        return [
            'total_orders' => $orders->count(),
            'completed_orders' => $orders->where('status', 'delivered')->count(),
            'pending_orders' => $orders->whereIn('status', ['pending', 'processing'])->count(),
            'cancelled_orders' => $orders->where('status', 'cancelled')->count(),
            'total_amount' => $orders->sum('total'),
            'total_items' => $orders->sum(function ($order) {
                return $order->items->sum('quantity');
            }),
            'first_order_date' => $orders->min('created_at')?->toISOString(),
            'last_order_date' => $orders->max('created_at')?->toISOString(),
            'favorite_products' => $this->getFavoriteProducts($orders),
            'order_status_breakdown' => $this->getOrderStatusBreakdown($orders),
            'monthly_spending' => $this->getMonthlySpending($orders),
        ];
    }

    /**
     * Get total amount spent by customer.
     */
    protected function getTotalSpent(): float
    {
        if (!$this->relationLoaded('orders')) {
            return (float) $this->orders()->sum('total');
        }

        return (float) $this->orders->where('status', '!=', 'cancelled')->sum('total');
    }

    /**
     * Get average order value.
     */
    protected function getAverageOrderValue(): float
    {
        if (!$this->relationLoaded('orders')) {
            $orders = $this->orders()->where('status', '!=', 'cancelled');
            $count = $orders->count();
            return $count > 0 ? (float) $orders->avg('total') : 0.0;
        }

        $completedOrders = $this->orders->where('status', '!=', 'cancelled');
        return $completedOrders->count() > 0 ? (float) $completedOrders->avg('total') : 0.0;
    }

    /**
     * Get last order date.
     */
    protected function getLastOrderDate(): ?string
    {
        if (!$this->relationLoaded('orders')) {
            return $this->orders()->latest()->value('created_at')?->toISOString();
        }

        return $this->orders->max('created_at')?->toISOString();
    }

    /**
     * Get customer lifetime value.
     */
    protected function getLifetimeValue(): float
    {
        $totalSpent = $this->getTotalSpent();
        $orderCount = $this->relationLoaded('orders') 
            ? $this->orders->where('status', '!=', 'cancelled')->count()
            : $this->orders()->where('status', '!=', 'cancelled')->count();

        // Simple LTV calculation based on total spent and frequency
        if ($orderCount === 0) {
            return 0.0;
        }

        // Factor in purchase frequency for LTV prediction
        $daysSinceFirstOrder = $this->getCustomerAgeDays();
        if ($daysSinceFirstOrder > 0) {
            $orderFrequency = $orderCount / $daysSinceFirstOrder * 365; // orders per year
            $predictedYears = min(5, max(1, $orderFrequency * 2)); // predict 1-5 years
            return $totalSpent * $predictedYears;
        }

        return $totalSpent;
    }

    /**
     * Get purchase frequency (orders per month).
     */
    protected function getPurchaseFrequency(): float
    {
        $daysSinceFirstOrder = $this->getCustomerAgeDays();
        
        if ($daysSinceFirstOrder <= 0) {
            return 0.0;
        }

        $orderCount = $this->relationLoaded('orders')
            ? $this->orders->where('status', '!=', 'cancelled')->count()
            : $this->orders()->where('status', '!=', 'cancelled')->count();

        return round($orderCount / ($daysSinceFirstOrder / 30), 2);
    }

    /**
     * Get customer segment based on purchase behavior.
     */
    protected function getCustomerSegment(): string
    {
        $totalSpent = $this->getTotalSpent();
        $frequency = $this->getPurchaseFrequency();
        $daysSinceLastOrder = $this->getDaysSinceLastOrder();

        // High-value customer
        if ($totalSpent > 1000 && $frequency > 1) {
            return 'vip';
        }

        // Frequent buyer
        if ($frequency > 2) {
            return 'loyal';
        }

        // Recent customer with good spending
        if ($totalSpent > 500 && $daysSinceLastOrder < 30) {
            return 'engaged';
        }

        // Inactive customer
        if ($daysSinceLastOrder > 90) {
            return 'inactive';
        }

        // At risk (spent money but hasn't ordered recently)
        if ($totalSpent > 100 && $daysSinceLastOrder > 60) {
            return 'at_risk';
        }

        // New customer
        if ($this->getCustomerAgeDays() < 30) {
            return 'new';
        }

        return 'regular';
    }

    /**
     * Get favorite products based on order history.
     */
    protected function getFavoriteProducts($orders): array
    {
        $productCounts = [];
        
        foreach ($orders as $order) {
            if ($order->relationLoaded('items')) {
                foreach ($order->items as $item) {
                    $productId = $item->product_id;
                    $productName = $item->product_name;
                    
                    if (!isset($productCounts[$productId])) {
                        $productCounts[$productId] = [
                            'id' => $productId,
                            'name' => $productName,
                            'quantity' => 0,
                            'total_spent' => 0,
                        ];
                    }
                    
                    $productCounts[$productId]['quantity'] += $item->quantity;
                    $productCounts[$productId]['total_spent'] += $item->line_total;
                }
            }
        }

        return array_slice(
            array_values(
                collect($productCounts)
                    ->sortByDesc('quantity')
                    ->toArray()
            ),
            0,
            5
        );
    }

    /**
     * Get order status breakdown.
     */
    protected function getOrderStatusBreakdown($orders): array
    {
        return $orders->groupBy('status')->map->count()->toArray();
    }

    /**
     * Get monthly spending for the last 12 months.
     */
    protected function getMonthlySpending($orders): array
    {
        $monthlyData = [];
        
        for ($i = 11; $i >= 0; $i--) {
            $month = now()->subMonths($i);
            $monthKey = $month->format('Y-m');
            $monthName = $month->format('M Y');
            
            $monthlySpent = $orders->filter(function ($order) use ($month) {
                return $order->created_at->isSameMonth($month) && $order->status !== 'cancelled';
            })->sum('total');
            
            $monthlyData[] = [
                'month' => $monthKey,
                'month_name' => $monthName,
                'total' => (float) $monthlySpent,
            ];
        }
        
        return $monthlyData;
    }

    /**
     * Get days since customer first order.
     */
    protected function getCustomerAgeDays(): int
    {
        if (!$this->relationLoaded('orders')) {
            $firstOrder = $this->orders()->oldest()->first();
            return $firstOrder ? now()->diffInDays($firstOrder->created_at) : 0;
        }

        $firstOrderDate = $this->orders->min('created_at');
        return $firstOrderDate ? now()->diffInDays($firstOrderDate) : 0;
    }

    /**
     * Get days since last order.
     */
    protected function getDaysSinceLastOrder(): int
    {
        if (!$this->relationLoaded('orders')) {
            $lastOrder = $this->orders()->latest()->first();
            return $lastOrder ? now()->diffInDays($lastOrder->created_at) : 999;
        }

        $lastOrderDate = $this->orders->max('created_at');
        return $lastOrderDate ? now()->diffInDays($lastOrderDate) : 999;
    }
}