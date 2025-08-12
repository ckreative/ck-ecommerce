<?php

namespace App\DTOs;

use App\DTOs\Contracts\DataTransferObject;
use JsonSerializable;
use Illuminate\Contracts\Support\Arrayable;

abstract class BaseDTO implements DataTransferObject, JsonSerializable, Arrayable
{
    /**
     * Convert the DTO to an array
     */
    public function toArray(): array
    {
        $properties = get_object_vars($this);
        
        // Filter out null values to keep payload lean
        $filtered = array_filter($properties, fn($value) => $value !== null);
        
        // Recursively convert nested DTOs
        return array_map(function ($value) {
            if ($value instanceof self) {
                return $value->toArray();
            }
            if (is_array($value)) {
                return array_map(fn($item) => $item instanceof self ? $item->toArray() : $item, $value);
            }
            return $value;
        }, $filtered);
    }
    
    /**
     * Convert the DTO to JSON
     */
    public function toJson($options = 0): string
    {
        return json_encode($this->toArray(), $options);
    }
    
    /**
     * Specify data which should be serialized to JSON
     */
    public function jsonSerialize(): array
    {
        return $this->toArray();
    }
    
    /**
     * Create DTO from Eloquent model
     */
    abstract public static function fromModel($model): static;
    
    /**
     * Create collection of DTOs from Eloquent collection
     */
    public static function collection($collection): array
    {
        return $collection->map(fn($model) => static::fromModel($model))->toArray();
    }
    
    /**
     * Get the size of the DTO in bytes
     */
    public function getSize(): int
    {
        return strlen($this->toJson());
    }
    
    /**
     * Get the size of the DTO in KB
     */
    public function getSizeInKb(): float
    {
        return round($this->getSize() / 1024, 2);
    }
    
    /**
     * Check if DTO exceeds size limit
     */
    public function exceedsSizeLimit(int $limitInKb = 100): bool
    {
        return $this->getSizeInKb() > $limitInKb;
    }
    
    /**
     * Get only specified fields from DTO
     */
    public function only(array $fields): array
    {
        $array = $this->toArray();
        return array_intersect_key($array, array_flip($fields));
    }
    
    /**
     * Get all fields except specified
     */
    public function except(array $fields): array
    {
        $array = $this->toArray();
        return array_diff_key($array, array_flip($fields));
    }
}