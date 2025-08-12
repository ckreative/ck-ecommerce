<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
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
            'order_number' => $this->order_number,
            'status' => $this->status,
            'payment_status' => $this->payment_status,
            'fulfillment_status' => $this->fulfillment_status,
            'total' => (float) $this->total,
            'subtotal' => (float) $this->subtotal,
            'tax' => (float) $this->tax,
            'shipping' => (float) $this->shipping,
            'discount_amount' => (float) $this->discount_amount,
            'items_count' => $this->items_count ?? $this->items()->count(),
            'total_quantity' => $this->getTotalQuantity(),
            'customer' => new CustomerResource($this->whenLoaded('customer')),
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'reviewed_at' => $this->reviewed_at?->toISOString(),
            'reviewed_by' => $this->whenLoaded('reviewedBy', function () {
                return [
                    'id' => $this->reviewedBy->id,
                    'name' => $this->reviewedBy->name,
                ];
            }),
            'shipped_at' => $this->shipped_at?->toISOString(),
            'delivered_at' => $this->delivered_at?->toISOString(),
            'cancelled_at' => $this->cancelled_at?->toISOString(),
            'tracking_number' => $this->tracking_number,
            'commission_amount' => (float) ($this->commission_amount ?? 0),
            'commission_details' => $this->when(
                $this->commission_amount > 0,
                $this->commission_details
            ),
            'notes' => $this->notes,
            'admin_notes' => $this->admin_notes,
            'created_at' => $this->created_at->toISOString(),
            'updated_at' => $this->updated_at->toISOString(),
        ];
    }

    /**
     * Get total quantity of items in the order.
     */
    protected function getTotalQuantity(): int
    {
        if (!$this->relationLoaded('items')) {
            return $this->items()->sum('quantity');
        }

        return $this->items->sum('quantity');
    }
}