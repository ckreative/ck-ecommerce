<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductRequest;
use App\Http\Resources\Product\ProductResource;
use App\Http\Resources\Product\ProductCollection;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ProductController extends Controller
{
    public function __construct()
    {
        $this->authorizeResource(Product::class, 'product');
    }

    public function index(Request $request): ProductCollection
    {
        $query = Product::query()
            ->with(['organization', 'shop', 'category'])
            ->active();

        // Filter by organization if provided
        if ($request->has('organization_id')) {
            $query->byOrganization($request->organization_id);
        }

        // Filter by shop if provided
        if ($request->has('shop_id')) {
            $query->byShop($request->shop_id);
        }

        // Filter by category if provided
        if ($request->has('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by stock status
        if ($request->has('stock_status')) {
            switch ($request->stock_status) {
                case 'in_stock':
                    $query->inStock();
                    break;
                case 'low_stock':
                    $query->lowStock();
                    break;
                case 'out_of_stock':
                    $query->where('stock_quantity', 0);
                    break;
            }
        }

        // Search
        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'ILIKE', "%{$search}%")
                  ->orWhere('description', 'ILIKE', "%{$search}%")
                  ->orWhere('sku', 'ILIKE', "%{$search}%");
            });
        }

        // Sort
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        
        if (in_array($sortBy, ['name', 'price', 'stock_quantity', 'created_at', 'updated_at'])) {
            $query->orderBy($sortBy, $sortOrder);
        }

        $products = $query->paginate($request->get('per_page', 15));

        return new ProductCollection($products);
    }

    public function store(ProductRequest $request): JsonResponse
    {
        $validated = $request->validated();
        
        // Set audit fields
        $validated['created_by'] = auth()->id();
        $validated['updated_by'] = auth()->id();

        $product = Product::create($validated);
        $product->load(['organization', 'shop', 'category']);

        return response()->json([
            'success' => true,
            'message' => 'Product created successfully.',
            'data' => new ProductResource($product),
        ], 201);
    }

    public function show(Product $product): JsonResponse
    {
        $product->load([
            'organization', 
            'shop', 
            'category', 
            'categories', 
            'designs',
            'creator',
            'updater'
        ]);

        return response()->json([
            'success' => true,
            'data' => new ProductResource($product),
        ]);
    }

    public function update(ProductRequest $request, Product $product): JsonResponse
    {
        $validated = $request->validated();
        
        // Set audit fields
        $validated['updated_by'] = auth()->id();

        $product->update($validated);
        $product->load(['organization', 'shop', 'category']);

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully.',
            'data' => new ProductResource($product),
        ]);
    }

    public function destroy(Product $product): JsonResponse
    {
        // Archive instead of delete
        $product->archive(auth()->id());

        return response()->json([
            'success' => true,
            'message' => 'Product archived successfully.',
        ]);
    }

    public function archive(Product $product): JsonResponse
    {
        $this->authorize('update', $product);
        
        $product->archive(auth()->id());

        return response()->json([
            'success' => true,
            'message' => 'Product archived successfully.',
            'data' => new ProductResource($product->refresh()),
        ]);
    }

    public function unarchive(Product $product): JsonResponse
    {
        $this->authorize('update', $product);
        
        $product->unarchive();

        return response()->json([
            'success' => true,
            'message' => 'Product unarchived successfully.',
            'data' => new ProductResource($product->refresh()),
        ]);
    }

    public function archived(Request $request): ProductCollection
    {
        $this->authorize('viewAny', Product::class);

        $query = Product::query()
            ->with(['organization', 'shop', 'category'])
            ->archived();

        // Apply same filters as index
        if ($request->has('organization_id')) {
            $query->byOrganization($request->organization_id);
        }

        if ($request->has('shop_id')) {
            $query->byShop($request->shop_id);
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'ILIKE', "%{$search}%")
                  ->orWhere('description', 'ILIKE', "%{$search}%")
                  ->orWhere('sku', 'ILIKE', "%{$search}%");
            });
        }

        $sortBy = $request->get('sort_by', 'archived_at');
        $sortOrder = $request->get('sort_order', 'desc');
        
        if (in_array($sortBy, ['name', 'price', 'archived_at'])) {
            $query->orderBy($sortBy, $sortOrder);
        }

        $products = $query->paginate($request->get('per_page', 15));

        return new ProductCollection($products);
    }

    public function bulkArchive(Request $request): JsonResponse
    {
        $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'required|string|exists:products,id',
        ]);

        $products = Product::whereIn('id', $request->ids)->get();
        
        foreach ($products as $product) {
            $this->authorize('update', $product);
            $product->archive(auth()->id());
        }

        return response()->json([
            'success' => true,
            'message' => count($products) . ' products archived successfully.',
        ]);
    }

    public function bulkUnarchive(Request $request): JsonResponse
    {
        $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'required|string|exists:products,id',
        ]);

        $products = Product::whereIn('id', $request->ids)->get();
        
        foreach ($products as $product) {
            $this->authorize('update', $product);
            $product->unarchive();
        }

        return response()->json([
            'success' => true,
            'message' => count($products) . ' products unarchived successfully.',
        ]);
    }

    public function stock(Product $product): JsonResponse
    {
        $this->authorize('view', $product);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $product->id,
                'sku' => $product->sku,
                'name' => $product->name,
                'stock_quantity' => $product->stock_quantity,
                'low_stock_threshold' => $product->low_stock_threshold,
                'track_inventory' => $product->track_inventory,
                'allow_backorder' => $product->allow_backorder,
                'stock_status' => $product->stock_status,
                'is_low_stock' => $product->isLowStock(),
                'last_restocked_at' => $product->last_restocked_at?->toISOString(),
            ],
        ]);
    }

    public function updateStock(Request $request, Product $product): JsonResponse
    {
        $this->authorize('update', $product);

        $request->validate([
            'action' => 'required|in:increment,decrement,set',
            'quantity' => 'required|integer|min:0',
            'reason' => 'nullable|string|max:255',
        ]);

        switch ($request->action) {
            case 'increment':
                $product->incrementStock($request->quantity);
                break;
            case 'decrement':
                $product->decrementStock($request->quantity);
                break;
            case 'set':
                $product->update([
                    'stock_quantity' => $request->quantity,
                    'last_restocked_at' => now(),
                ]);
                break;
        }

        return response()->json([
            'success' => true,
            'message' => 'Stock updated successfully.',
            'data' => [
                'id' => $product->id,
                'stock_quantity' => $product->fresh()->stock_quantity,
                'stock_status' => $product->fresh()->stock_status,
            ],
        ]);
    }
}