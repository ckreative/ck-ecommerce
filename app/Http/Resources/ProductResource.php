<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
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
            'description' => $this->description,
            'sku' => $this->sku,
            'slug' => $this->slug,
            'price' => (float) $this->price,
            'cost' => (float) ($this->cost ?? 0),
            'stock_quantity' => $this->stock_quantity,
            'low_stock_threshold' => $this->low_stock_threshold,
            'status' => $this->status,
            'type' => $this->type,
            'weight' => $this->weight ? (float) $this->weight : null,
            'dimensions' => $this->dimensions,
            'color' => $this->color,
            'size' => $this->size,
            'material' => $this->material,
            'meta_description' => $this->meta_description,
            'images' => $this->images ?? [],
            'gallery' => $this->gallery ?? [],
            'featured_image' => $this->featured_image,
            'track_inventory' => (bool) $this->track_inventory,
            'allow_backorder' => (bool) $this->allow_backorder,
            'is_low_stock' => $this->track_inventory && $this->stock_quantity <= ($this->low_stock_threshold ?? 0),
            'is_out_of_stock' => $this->track_inventory && $this->stock_quantity <= 0,
            'profit_margin' => $this->cost && $this->price ? (($this->price - $this->cost) / $this->price * 100) : null,
            'category' => $this->whenLoaded('category', function () {
                return [
                    'id' => $this->category->id,
                    'name' => $this->category->name,
                    'slug' => $this->category->slug,
                ];
            }),
            'organization_id' => $this->organization_id,
            'shop_id' => $this->shop_id,
            'created_at' => $this->created_at->toISOString(),
            'updated_at' => $this->updated_at->toISOString(),
        ];
    }
}