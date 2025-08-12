<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class OrderItemResource extends JsonResource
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
            'product_id' => $this->product_id,
            'product_name' => $this->product_name,
            'product_sku' => $this->product_sku,
            'quantity' => $this->quantity,
            'unit_price' => (float) $this->unit_price,
            'line_total' => (float) $this->line_total,
            'product_details' => $this->product_details,
            'design_id' => $this->design_id,
            'commission_rate' => $this->commission_rate,
            'commission_amount' => (float) ($this->commission_amount ?? 0),
            'commission_status' => $this->commission_status,
            'product' => new ProductResource($this->whenLoaded('product')),
            'design' => $this->whenLoaded('design', function () {
                return [
                    'id' => $this->design->id,
                    'name' => $this->design->name,
                    'designer' => $this->design->designer ? [
                        'id' => $this->design->designer->id,
                        'name' => $this->design->designer->name,
                    ] : null,
                ];
            }),
        ];
    }
}