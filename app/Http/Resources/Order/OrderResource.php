<?php

namespace App\Http\Resources\Order;

use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status,
            'payment_status' => $this->payment_status,
            'fulfillment_status' => $this->fulfillment_status,
            
            // Amounts
            'subtotal' => (string) $this->subtotal,
            'tax_amount' => (string) $this->tax_amount,
            'shipping_amount' => (string) $this->shipping_amount,
            'discount_amount' => (string) $this->discount_amount,
            'total_amount' => (string) $this->total_amount,
            'commission_amount' => (string) $this->commission_amount,
            'currency' => $this->currency,
            'exchange_rate' => (string) $this->exchange_rate,
            
            // Addresses
            'billing_address' => $this->billing_address,
            'shipping_address' => $this->shipping_address,
            'shipping_method' => $this->shipping_method,
            'tracking_number' => $this->tracking_number,
            
            // Payment
            'payment_method' => $this->payment_method,
            'transaction_id' => $this->transaction_id,
            'payment_details' => $this->payment_details,
            
            // Notes and metadata
            'customer_notes' => $this->customer_notes,
            'admin_notes' => $this->admin_notes,
            'metadata' => $this->metadata,
            
            // Relations
            'organization' => $this->whenLoaded('organization', function () {
                return [
                    'id' => $this->organization->id,
                    'name' => $this->organization->name,
                    'slug' => $this->organization->slug,
                ];
            }),
            
            'shop' => $this->whenLoaded('shop', function () {
                return [
                    'id' => $this->shop->id,
                    'name' => $this->shop->name,
                    'slug' => $this->shop->slug,
                ];
            }),
            
            'customer' => $this->whenLoaded('customer', function () {
                return [
                    'id' => $this->customer->id,
                    'name' => $this->customer->name,
                    'email' => $this->customer->email,
                    'phone' => $this->customer->phone,
                ];
            }),
            
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            
            'reviewed_by' => $this->whenLoaded('reviewedBy', function () {
                return $this->reviewedBy ? [
                    'id' => $this->reviewedBy->id,
                    'name' => $this->reviewedBy->name,
                    'email' => $this->reviewedBy->email,
                ] : null;
            }),
            
            // Commission details (computed attribute from model)
            'commission_details' => $this->when(
                $this->commission_amount > 0,
                $this->commission_details
            ),
            
            // Timestamps
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'reviewed_at' => $this->reviewed_at?->toISOString(),
            'shipped_at' => $this->shipped_at?->toISOString(),
            'delivered_at' => $this->delivered_at?->toISOString(),
            'cancelled_at' => $this->cancelled_at?->toISOString(),
        ];
    }
}