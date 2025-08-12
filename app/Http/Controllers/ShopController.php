<?php

namespace App\Http\Controllers;

use App\Models\Organization;
use App\Models\Shop;
use App\Models\Product;
use App\Models\Category;
use App\Models\Design;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ShopController extends Controller
{
    public function dashboard(Organization $organization, Shop $shop)
    {
        $this->authorize('view', $shop);

        $stats = [
            'total_revenue' => 0, // TODO: Calculate from orders
            'revenue_change' => '+12.5%',
            'total_orders' => 0, // TODO: Count from orders
            'orders_change' => '+8.2%',
            'active_products' => 0, // TODO: Count from products
            'products_change' => '+4',
            'total_customers' => 0, // TODO: Count from customers
            'customers_change' => '+15.3%',
            'pending_orders' => 0, // TODO: Count pending orders
        ];

        $recentOrders = []; // TODO: Fetch recent orders
        $topProducts = []; // TODO: Fetch top selling products

        return Inertia::render('Shop/Dashboard', [
            'organization' => $organization,
            'shop' => $shop,
            'stats' => $stats,
            'recentOrders' => $recentOrders,
            'topProducts' => $topProducts,
        ]);
    }

    public function products(Organization $organization, Shop $shop, Request $request)
    {
        $this->authorize('view', $shop);

        // Get products for this shop with proper formatting
        $products = Product::where('shop_id', $shop->id)
            ->paginate(15);

        // Format products for the component
        $formattedProducts = $products->map(function ($product) {
            return [
                'id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'price' => $product->price,
                'stock_quantity' => $product->quantity ?? 0,
                'status' => $product->status,
                'is_archived' => $product->archived_at !== null,
                'stock_status' => $this->getStockStatus($product),
                'formatted_price' => '$' . number_format($product->price, 2),
                'created_at' => $product->created_at->toISOString(),
            ];
        });

        return Inertia::render('Shop/Products/Index', [
            'organization' => [
                'id' => $organization->id,
                'name' => $organization->name,
            ],
            'shop' => [
                'id' => $shop->id,
                'name' => $shop->name,
            ],
            'products' => [
                'data' => $formattedProducts,
                'meta' => [
                    'current_page' => $products->currentPage(),
                    'last_page' => $products->lastPage(),
                    'total' => $products->total(),
                ]
            ]
        ]);
    }

    private function getStockStatus($product)
    {
        if ($product->quantity <= 0) {
            return 'out_of_stock';
        } elseif ($product->quantity <= ($product->low_stock_threshold ?? 10)) {
            return 'low_stock';
        }
        return 'in_stock';
    }

    public function createProduct(Organization $organization, Shop $shop)
    {
        $this->authorize('update', $shop);

        return Inertia::render('Shop/Products/Create', [
            'organization' => $organization,
            'shop' => $shop,
        ]);
    }

    public function storeProduct(Organization $organization, Shop $shop, Request $request)
    {
        $this->authorize('update', $shop);

        // TODO: Implement product creation
        
        return redirect()->route('shop.products', [$organization->id, $shop->id])
            ->with('success', 'Product created successfully.');
    }

    public function orders(Organization $organization, Shop $shop)
    {
        $this->authorize('view', $shop);

        $orders = []; // TODO: Implement when orders table exists

        return Inertia::render('Shop/Orders/Index', [
            'organization' => $organization,
            'shop' => $shop,
            'orders' => $orders,
        ]);
    }

    public function customers(Organization $organization, Shop $shop)
    {
        $this->authorize('view', $shop);

        $customers = []; // TODO: Implement when customers table exists

        return Inertia::render('Shop/Customers/Index', [
            'organization' => $organization,
            'shop' => $shop,
            'customers' => $customers,
        ]);
    }

    public function analytics(Organization $organization, Shop $shop)
    {
        $this->authorize('view', $shop);

        return Inertia::render('Shop/Analytics', [
            'organization' => $organization,
            'shop' => $shop,
        ]);
    }

    public function settings(Organization $organization, Shop $shop)
    {
        $this->authorize('update', $shop);

        return Inertia::render('Shop/Settings', [
            'organization' => $organization,
            'shop' => $shop,
        ]);
    }

    public function updateSettings(Organization $organization, Shop $shop, Request $request)
    {
        $this->authorize('update', $shop);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'currency' => 'required|string|size:3',
            'timezone' => 'required|string',
            'type' => 'required|in:shop,mini-shop',
        ]);

        $shop->update($validated);

        return redirect()->route('shop.settings', [$organization->id, $shop->id])
            ->with('success', 'Shop settings updated successfully.');
    }

    public function editProduct(Organization $organization, Shop $shop, Product $product)
    {
        $this->authorize('update', $shop);
        
        // Ensure product belongs to this shop
        if ($product->shop_id !== $shop->id) {
            abort(404);
        }

        // Load relationships
        $product->load(['category', 'designs']);

        return Inertia::render('Shop/Products/Edit', [
            'organization' => [
                'id' => $organization->id,
                'name' => $organization->name,
            ],
            'shop' => [
                'id' => $shop->id,
                'name' => $shop->name,
            ],
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'description' => $product->description,
                'price' => $product->price,
                'cost' => $product->cost,
                'stock_quantity' => $product->stock_quantity ?? 0,
                'low_stock_threshold' => $product->low_stock_threshold ?? 10,
                'status' => $product->status,
                'track_inventory' => $product->track_inventory ?? true,
                'allow_backorder' => $product->allow_backorder ?? false,
                'is_archived' => $product->is_archived ?? false,
                'category' => $product->category,
                'designs' => $product->designs,
                'created_at' => $product->created_at->toISOString(),
                'updated_at' => $product->updated_at->toISOString(),
            ],
            'categories' => Category::all(),
            'designs' => Design::where('status', 'approved')->get(),
        ]);
    }

    public function updateProduct(Organization $organization, Shop $shop, Product $product, Request $request)
    {
        $this->authorize('update', $shop);
        
        // Ensure product belongs to this shop
        if ($product->shop_id !== $shop->id) {
            abort(404);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'sku' => 'required|string|unique:products,sku,' . $product->id,
            'price' => 'required|numeric|min:0',
            'cost' => 'nullable|numeric|min:0',
            'stock_quantity' => 'nullable|integer|min:0',
            'low_stock_threshold' => 'nullable|integer|min:0',
            'status' => 'required|in:active,inactive,draft',
            'category_id' => 'nullable|uuid|exists:categories,id',
            'track_inventory' => 'boolean',
            'allow_backorder' => 'boolean',
            'is_archived' => 'boolean',
            'design_ids' => 'nullable|array',
            'design_ids.*' => 'uuid|exists:designs,id',
        ]);

        // Update the product
        $product->update($validated);

        // Sync design relationships if provided
        if (isset($validated['design_ids'])) {
            $product->designs()->sync($validated['design_ids']);
        }

        return redirect()->route('shop.products.index', [$organization->id, $shop->id])
            ->with('success', 'Product updated successfully.');
    }

    public function destroyProduct(Organization $organization, Shop $shop, $product)
    {
        $this->authorize('update', $shop);

        // TODO: Implement product deletion
        
        return redirect()->route('shop.products', [$organization->id, $shop->id])
            ->with('success', 'Product deleted successfully.');
    }

    public function showOrder(Organization $organization, Shop $shop, $order)
    {
        $this->authorize('view', $shop);

        // TODO: Implement when orders table exists
        return Inertia::render('Shop/Orders/Show', [
            'organization' => $organization,
            'shop' => $shop,
            'order' => $order,
        ]);
    }

    public function updateOrderStatus(Organization $organization, Shop $shop, $order, Request $request)
    {
        $this->authorize('update', $shop);

        // TODO: Implement order status updating
        
        return redirect()->route('shop.orders', [$organization->id, $shop->id])
            ->with('success', 'Order status updated successfully.');
    }

    public function showCustomer(Organization $organization, Shop $shop, $customer)
    {
        $this->authorize('view', $shop);

        // TODO: Implement when customers table exists
        return Inertia::render('Shop/Customers/Show', [
            'organization' => $organization,
            'shop' => $shop,
            'customer' => $customer,
        ]);
    }

    public function inventory(Organization $organization, Shop $shop)
    {
        $this->authorize('view', $shop);

        // TODO: Implement inventory management
        return Inertia::render('Shop/Inventory/Index', [
            'organization' => $organization,
            'shop' => $shop,
        ]);
    }

    public function promotions(Organization $organization, Shop $shop)
    {
        $this->authorize('view', $shop);

        // TODO: Implement promotions management
        return Inertia::render('Shop/Promotions/Index', [
            'organization' => $organization,
            'shop' => $shop,
        ]);
    }
}