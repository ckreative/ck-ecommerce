<?php

namespace App\DTOs\Contracts;

interface DataTransferObject
{
    /**
     * Convert the DTO to an array
     */
    public function toArray(): array;
    
    /**
     * Convert the DTO to JSON
     */
    public function toJson(): string;
    
    /**
     * Create DTO from Eloquent model
     */
    public static function fromModel($model): static;
}