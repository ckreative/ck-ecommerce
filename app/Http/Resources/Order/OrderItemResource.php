<?php

namespace App\Http\Resources\Order;

use Illuminate\Http\Resources\Json\JsonResource;

class OrderItemResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'order_id' => $this->order_id,
            
            // Product information
            'product_id' => $this->product_id,
            'product_name' => $this->product_name,
            'product_sku' => $this->product_sku,
            'product_snapshot' => $this->product_snapshot,
            
            // Pricing
            'quantity' => $this->quantity,
            'price' => (string) $this->price,
            'discount_amount' => (string) $this->discount_amount,
            'tax_amount' => (string) $this->tax_amount,
            'line_total' => (string) $this->line_total,
            
            // Commission
            'commission_rate' => (string) $this->commission_rate,
            'commission_amount' => (string) $this->commission_amount,
            'commission_status' => $this->commission_status,
            
            // Customization
            'customization' => $this->customization,
            'metadata' => $this->metadata,
            
            // Fulfillment
            'fulfillment_status' => $this->fulfillment_status,
            'fulfilled_at' => $this->fulfilled_at?->toISOString(),
            
            // Relations
            'product' => $this->whenLoaded('product', function () {
                return [
                    'id' => $this->product->id,
                    'name' => $this->product->name,
                    'sku' => $this->product->sku,
                    'price' => (string) $this->product->price,
                ];
            }),
            
            'design' => $this->whenLoaded('design', function () {
                return $this->design ? [
                    'id' => $this->design->id,
                    'name' => $this->design->name,
                    'commission_type' => $this->design->commission_type,
                    'commission_percentage' => (string) $this->design->commission_percentage,
                    'flat_fee' => (string) $this->design->flat_fee,
                    'designer' => $this->design->whenLoaded('designer', function () {
                        return [
                            'id' => $this->design->designer->id,
                            'name' => $this->design->designer->name,
                            'email' => $this->design->designer->email,
                        ];
                    }),
                ] : null;
            }),
            
            // Timestamps
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}