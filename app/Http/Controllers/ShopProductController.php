<?php

namespace App\Http\Controllers;

use App\Models\Organization;
use App\Models\Shop;
use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ShopProductController extends Controller
{
    /**
     * Display a listing of products.
     */
    public function index(Organization $organization, Shop $shop, Request $request)
    {
        // Skip authorization for super admins
        if (!auth()->user()->is_super_admin) {
            $this->authorize('view', $shop);
        }

        $query = Product::query()
            ->where('shop_id', $shop->id)
            ->with(['category', 'designs']);

        // Apply search filter
        if ($request->has('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('sku', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // Apply status filter
        if ($request->has('status')) {
            $query->where('status', $request->get('status'));
        }

        // Apply stock filter
        if ($request->has('stock_status')) {
            $stockStatus = $request->get('stock_status');
            if ($stockStatus === 'out_of_stock') {
                $query->where('quantity', 0);
            } elseif ($stockStatus === 'low_stock') {
                $query->whereBetween('quantity', [1, 10]);
            } elseif ($stockStatus === 'in_stock') {
                $query->where('quantity', '>', 10);
            }
        }

        // Apply archived filter
        if ($request->has('show_archived') && $request->get('show_archived')) {
            $query->whereNotNull('archived_at');
        } else {
            $query->whereNull('archived_at');
        }

        // Apply sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Paginate results
        $products = $query->paginate($request->get('per_page', 15));

        // Transform products for frontend
        $products->getCollection()->transform(function ($product) {
            return [
                'id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'price' => $product->price,
                'stock_quantity' => $product->quantity ?? 0,
                'status' => $product->status,
                'is_archived' => !is_null($product->archived_at),
                'stock_status' => $this->getStockStatus($product),
                'formatted_price' => '$' . number_format($product->price, 2),
                'created_at' => $product->created_at->toISOString(),
                'category' => $product->category,
                'designs' => $product->designs,
            ];
        });

        return Inertia::render('Shop/Products/Index', [
            'organization' => $organization,
            'shop' => $shop,
            'products' => [
                'data' => $products->items(),
                'meta' => [
                    'current_page' => $products->currentPage(),
                    'last_page' => $products->lastPage(),
                    'total' => $products->total(),
                    'per_page' => $products->perPage(),
                    'from' => $products->firstItem(),
                    'to' => $products->lastItem(),
                ],
                'links' => [
                    'first' => $products->url(1),
                    'last' => $products->url($products->lastPage()),
                    'prev' => $products->previousPageUrl(),
                    'next' => $products->nextPageUrl(),
                ],
            ],
            'filters' => $request->only(['search', 'status', 'stock_status', 'show_archived', 'sort_by', 'sort_order']),
        ]);
    }

    /**
     * Show the form for creating a new product.
     */
    public function create(Organization $organization, Shop $shop)
    {
        $this->authorize('create', [Product::class, $shop]);

        return Inertia::render('Shop/Products/Create', [
            'organization' => $organization,
            'shop' => $shop,
            'categories' => $shop->categories()->get(),
            'designs' => $shop->designs()->where('status', 'approved')->get(),
        ]);
    }

    /**
     * Store a newly created product.
     */
    public function store(Request $request, Organization $organization, Shop $shop)
    {
        $this->authorize('create', [Product::class, $shop]);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'sku' => 'required|string|unique:products,sku',
            'price' => 'required|numeric|min:0',
            'cost' => 'nullable|numeric|min:0',
            'quantity' => 'nullable|integer|min:0',
            'status' => 'required|in:active,inactive,draft',
            'category_id' => 'nullable|uuid|exists:categories,id',
            'design_ids' => 'nullable|array',
            'design_ids.*' => 'uuid|exists:designs,id',
        ]);

        $product = new Product($validated);
        $product->shop_id = $shop->id;
        $product->save();

        if (!empty($validated['design_ids'])) {
            $product->designs()->attach($validated['design_ids']);
        }

        return redirect()->route('shop.products.index', [$organization, $shop])
            ->with('success', 'Product created successfully.');
    }

    /**
     * Show the form for editing a product.
     */
    public function edit(Organization $organization, Shop $shop, Product $product)
    {
        $this->authorize('update', $product);

        return Inertia::render('Shop/Products/Edit', [
            'organization' => $organization,
            'shop' => $shop,
            'product' => $product->load(['category', 'designs']),
            'categories' => $shop->categories()->get(),
            'designs' => $shop->designs()->where('status', 'approved')->get(),
        ]);
    }

    /**
     * Update the specified product.
     */
    public function update(Request $request, Organization $organization, Shop $shop, Product $product)
    {
        $this->authorize('update', $product);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'sku' => 'required|string|unique:products,sku,' . $product->id,
            'price' => 'required|numeric|min:0',
            'cost' => 'nullable|numeric|min:0',
            'quantity' => 'nullable|integer|min:0',
            'status' => 'required|in:active,inactive,draft',
            'category_id' => 'nullable|uuid|exists:categories,id',
            'design_ids' => 'nullable|array',
            'design_ids.*' => 'uuid|exists:designs,id',
        ]);

        $product->update($validated);

        if (isset($validated['design_ids'])) {
            $product->designs()->sync($validated['design_ids']);
        }

        return redirect()->route('shop.products.index', [$organization, $shop])
            ->with('success', 'Product updated successfully.');
    }

    /**
     * Archive the specified product.
     */
    public function archive(Organization $organization, Shop $shop, Product $product)
    {
        $this->authorize('delete', $product);

        $product->archived_at = now();
        $product->save();

        return back()->with('success', 'Product archived successfully.');
    }

    /**
     * Restore the specified product.
     */
    public function restore(Organization $organization, Shop $shop, Product $product)
    {
        $this->authorize('update', $product);

        $product->archived_at = null;
        $product->save();

        return back()->with('success', 'Product restored successfully.');
    }

    /**
     * Bulk archive products.
     */
    public function bulkArchive(Request $request, Organization $organization, Shop $shop)
    {
        $validated = $request->validate([
            'product_ids' => 'required|array',
            'product_ids.*' => 'uuid|exists:products,id',
        ]);

        $products = Product::whereIn('id', $validated['product_ids'])
            ->where('shop_id', $shop->id)
            ->get();

        foreach ($products as $product) {
            $this->authorize('delete', $product);
            $product->archived_at = now();
            $product->save();
        }

        return back()->with('success', count($products) . ' products archived successfully.');
    }

    /**
     * Bulk restore products.
     */
    public function bulkRestore(Request $request, Organization $organization, Shop $shop)
    {
        $validated = $request->validate([
            'product_ids' => 'required|array',
            'product_ids.*' => 'uuid|exists:products,id',
        ]);

        $products = Product::whereIn('id', $validated['product_ids'])
            ->where('shop_id', $shop->id)
            ->get();

        foreach ($products as $product) {
            $this->authorize('update', $product);
            $product->archived_at = null;
            $product->save();
        }

        return back()->with('success', count($products) . ' products restored successfully.');
    }

    /**
     * Get stock status for a product.
     */
    private function getStockStatus(Product $product): string
    {
        if (!$product->track_inventory) {
            return 'unlimited';
        }

        if ($product->quantity === 0) {
            return 'out_of_stock';
        }

        if ($product->quantity <= ($product->low_stock_threshold ?? 10)) {
            return 'low_stock';
        }

        return 'in_stock';
    }
}