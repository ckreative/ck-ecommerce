<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Http\Requests\CategoryAssignRequest;
use App\Http\Resources\Category\CategoryResource;
use App\Http\Resources\Category\CategoryCollection;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class CategoryController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    /**
     * Display a listing of categories (view only).
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Category::class);

        $query = Category::query();

        // Filter by organization if user is not super admin
        if (!auth()->user()->isSuperAdmin()) {
            $organizationIds = auth()->user()->organizations()->pluck('organizations.id');
            $query->whereHas('products.shops', function ($q) use ($organizationIds) {
                $q->whereIn('shops.organization_id', $organizationIds);
            });
        }

        // Apply filters
        if ($request->filled('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->filled('parent_id')) {
            $query->where('parent_id', $request->get('parent_id'));
        }

        if ($request->filled('level')) {
            $query->where('level', $request->get('level'));
        }

        // Load relationships
        $query->with(['parent', 'children']);

        // Pagination
        $perPage = min($request->get('per_page', 15), 100);
        $categories = $query->orderBy('name')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => new CategoryCollection($categories),
            'meta' => [
                'total' => $categories->total(),
                'per_page' => $categories->perPage(),
                'current_page' => $categories->currentPage(),
                'last_page' => $categories->lastPage(),
            ],
        ]);
    }

    /**
     * Assign products to a category.
     */
    public function assignToProduct(CategoryAssignRequest $request, Category $category): JsonResponse
    {
        Gate::authorize('assignToProduct', $category);

        $productIds = $request->validated('product_ids');
        $isPrimary = $request->validated('is_primary', false);

        // Get products that user has access to
        $products = Product::whereIn('id', $productIds);
        
        if (!auth()->user()->isSuperAdmin()) {
            $organizationIds = auth()->user()->organizations()->pluck('organizations.id');
            $products->whereHas('shop', function ($q) use ($organizationIds) {
                $q->whereIn('organization_id', $organizationIds);
            });
        }

        $accessibleProducts = $products->get();

        if ($accessibleProducts->count() !== count($productIds)) {
            return response()->json([
                'success' => false,
                'message' => 'Some products are not accessible or do not exist.',
            ], 403);
        }

        // If this is a primary category assignment, remove primary from other categories
        if ($isPrimary) {
            foreach ($accessibleProducts as $product) {
                $product->categories()->updateExistingPivot(
                    $product->categories()->pluck('categories.id')->toArray(),
                    ['is_primary' => false]
                );
            }
        }

        // Assign products to category
        foreach ($accessibleProducts as $product) {
            $product->categories()->syncWithoutDetaching([
                $category->id => [
                    'is_primary' => $isPrimary,
                    'assigned_at' => now(),
                    'assigned_by' => auth()->id(),
                ]
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Products successfully assigned to category.',
            'data' => [
                'category' => new CategoryResource($category->load('products')),
                'assigned_products_count' => $accessibleProducts->count(),
            ],
        ]);
    }
}