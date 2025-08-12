<?php

namespace App\Models;

use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use HasUuid, SoftDeletes;
    
    protected $fillable = [
        'name',
        'description',
        'price',
        'sku',
        'category_id',
        'organization_id',
        'shop_id',
        'cost',
        'stock_quantity',
        'low_stock_threshold',
        'status',
        'type',
        'weight',
        'dimensions',
        'color',
        'size',
        'material',
        'slug',
        'meta_description',
        'images',
        'gallery',
        'featured_image',
        'track_inventory',
        'allow_backorder',
        'last_restocked_at',
        'is_archived',
        'archived_at',
        'archived_by',
        'created_by',
        'updated_by'
    ];
    
    protected $casts = [
        'price' => 'decimal:2',
        'cost' => 'decimal:2',
        'weight' => 'decimal:3',
        'dimensions' => 'array',
        'images' => 'array',
        'gallery' => 'array',
        'track_inventory' => 'boolean',
        'allow_backorder' => 'boolean',
        'is_archived' => 'boolean',
        'last_restocked_at' => 'datetime',
        'archived_at' => 'datetime'
    ];
    
    protected $dates = [
        'last_restocked_at',
        'archived_at'
    ];
    
    // Archive instead of delete
    protected static function booted()
    {
        static::deleting(function ($product) {
            if (!$product->is_archived) {
                $product->archive();
                return false; // Prevent actual deletion
            }
        });
    }
    
    // Multi-tenant relationships
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }
    
    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }
    
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
    
    // Category relationships
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'product_categories')
            ->withPivot(['is_primary', 'sort_order', 'auto_assigned', 'import_source', 'import_confidence'])
            ->withTimestamps();
    }
    
    public function primaryCategory(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'primary_category_id');
    }
    
    // Design relationships
    public function designs(): BelongsToMany
    {
        return $this->belongsToMany(Design::class, 'product_designs')
            ->withPivot(['commission_percentage', 'flat_fee', 'commission_type', 'is_primary', 'position', 'placement', 'customization_options', 'metadata', 'associated_at', 'associated_by'])
            ->withTimestamps();
    }
    
    // Order relationships
    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
    
    // Audit relationships
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
    
    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
    
    public function archiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'archived_by');
    }
    
    // Scopes
    public function scopeActive($query)
    {
        return $query->whereNull('archived_at');
    }
    
    public function scopeArchived($query)
    {
        return $query->where('is_archived', true);
    }
    
    public function scopeInStock($query)
    {
        return $query->where('stock_quantity', '>', 0);
    }
    
    public function scopeLowStock($query)
    {
        return $query->whereColumn('stock_quantity', '<=', 'low_stock_threshold');
    }
    
    public function scopeByOrganization($query, $organizationId)
    {
        return $query->where('organization_id', $organizationId);
    }
    
    public function scopeByShop($query, $shopId)
    {
        return $query->where('shop_id', $shopId);
    }
    
    // Archive functionality
    public function archive($userId = null)
    {
        $this->update([
            'is_archived' => true,
            'archived_at' => now(),
            'archived_by' => $userId ?? auth()->id()
        ]);
        
        return $this;
    }
    
    public function unarchive()
    {
        $this->update([
            'is_archived' => false,
            'archived_at' => null,
            'archived_by' => null
        ]);
        
        return $this;
    }
    
    // Inventory management
    public function decrementStock($quantity)
    {
        if ($this->track_inventory) {
            $this->decrement('stock_quantity', $quantity);
        }
        
        return $this;
    }
    
    public function incrementStock($quantity)
    {
        if ($this->track_inventory) {
            $this->increment('stock_quantity', $quantity);
            $this->update(['last_restocked_at' => now()]);
        }
        
        return $this;
    }
    
    public function isInStock($quantity = 1)
    {
        if (!$this->track_inventory) {
            return true;
        }
        
        return $this->stock_quantity >= $quantity || $this->allow_backorder;
    }
    
    public function isLowStock()
    {
        return $this->track_inventory && $this->stock_quantity <= $this->low_stock_threshold;
    }
    
    // Utility methods
    public function getRouteKeyName()
    {
        return 'slug';
    }
    
    public function getFeaturedImageUrlAttribute()
    {
        return $this->featured_image ? asset('storage/' . $this->featured_image) : null;
    }
    
    public function getFormattedPriceAttribute()
    {
        return '$' . number_format($this->price, 2);
    }
    
    public function getStockStatusAttribute()
    {
        if (!$this->track_inventory) {
            return 'unlimited';
        }
        
        if ($this->stock_quantity <= 0) {
            return $this->allow_backorder ? 'backorder' : 'out_of_stock';
        }
        
        if ($this->isLowStock()) {
            return 'low_stock';
        }
        
        return 'in_stock';
    }
}
