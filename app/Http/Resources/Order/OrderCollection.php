<?php

namespace App\Http\Resources\Order;

use App\Http\Resources\BaseResourceCollection;

class OrderCollection extends BaseResourceCollection
{
    /**
     * Transform the resource collection into an array.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return array
     */
    public function toArray($request)
    {
        return [
            'data' => OrderResource::collection($this->collection),
            'summary' => $this->when($request->has('include_summary'), function () {
                return $this->calculateSummary();
            }),
        ];
    }

    /**
     * Calculate summary statistics for the order collection.
     *
     * @return array
     */
    protected function calculateSummary(): array
    {
        $orders = $this->collection;

        return [
            'total_orders' => $orders->count(),
            'total_amount' => (string) $orders->sum('total_amount'),
            'total_commission' => (string) $orders->sum('commission_amount'),
            'status_breakdown' => $orders->groupBy('status')->map(function ($group) {
                return [
                    'count' => $group->count(),
                    'total_amount' => (string) $group->sum('total_amount'),
                ];
            }),
            'payment_status_breakdown' => $orders->groupBy('payment_status')->map(function ($group) {
                return [
                    'count' => $group->count(),
                    'total_amount' => (string) $group->sum('total_amount'),
                ];
            }),
            'fulfillment_status_breakdown' => $orders->groupBy('fulfillment_status')->map(function ($group) {
                return [
                    'count' => $group->count(),
                    'total_amount' => (string) $group->sum('total_amount'),
                ];
            }),
            'reviewed_orders' => $orders->whereNotNull('reviewed_at')->count(),
            'unreviewed_orders' => $orders->whereNull('reviewed_at')->count(),
            'orders_with_commission' => $orders->where('commission_amount', '>', 0)->count(),
        ];
    }
}