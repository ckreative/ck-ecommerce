<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Services\CategoryImportService;
use App\DTOs\CategoryDTO;
use App\Http\Requests\Shop\CategoryImportRequest;
use App\Http\Resources\Shop\CategoryResource;
use App\Http\Resources\Shop\CategoryCollection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function __construct(
        protected CategoryImportService $categoryImportService
    ) {}

    public function index(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $categories = $this->categoryImportService->getShopCategories(
            organizationId: $organizationId,
            shopId: $shopId,
            filters: $request->only(['import_source', 'search', 'hierarchy_level']),
            perPage: $request->get('per_page', 20)
        );

        return Inertia::render('Shop/Categories/Index', [
            'categories' => new CategoryCollection($categories),
            'filters' => $request->only(['import_source', 'search', 'hierarchy_level']),
            'stats' => $this->categoryImportService->getCategoryStats($organizationId, $shopId),
            'hierarchy' => $this->categoryImportService->getCategoryHierarchy($organizationId, $shopId)
        ]);
    }

    public function import(): Response
    {
        return Inertia::render('Shop/Categories/Import', [
            'googleApiEnabled' => config('services.google.taxonomy_api_key') !== null,
            'importHistory' => $this->categoryImportService->getImportHistory(10)
        ]);
    }

    public function importFromGoogle(CategoryImportRequest $request)
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        try {
            $importResult = $this->categoryImportService->importFromGoogleTaxonomy(
                organizationId: $organizationId,
                shopId: $shopId,
                keywords: $request->keywords,
                parentCategoryId: $request->parent_category_id,
                maxDepth: $request->max_depth ?? 3,
                autoAssignProducts: $request->auto_assign_products ?? false
            );

            return response()->json([
                'message' => 'Google category import completed successfully.',
                'imported' => $importResult['imported'],
                'skipped' => $importResult['skipped'],
                'errors' => $importResult['errors']
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Import failed: ' . $e->getMessage()
            ], 422);
        }
    }

    public function preview(Request $request)
    {
        $request->validate([
            'keywords' => 'required|array|min:1',
            'keywords.*' => 'string|max:100',
            'parent_category_id' => 'nullable|exists:categories,id',
            'max_depth' => 'integer|between:1,5'
        ]);

        $preview = $this->categoryImportService->previewGoogleImport(
            keywords: $request->keywords,
            parentCategoryId: $request->parent_category_id,
            maxDepth: $request->max_depth ?? 3
        );

        return response()->json([
            'preview' => $preview,
            'total_categories' => count($preview),
            'estimated_duration' => count($preview) * 0.5 // seconds
        ]);
    }

    public function show(Request $request, Category $category): Response
    {
        $category->load(['parent', 'children', 'products']);

        return Inertia::render('Shop/Categories/Show', [
            'category' => new CategoryResource($category),
            'breadcrumb' => $this->categoryImportService->getCategoryBreadcrumb($category),
            'subcategories' => new CategoryCollection($category->children),
            'products' => $category->products()->paginate(12)
        ]);
    }

    public function assignProducts(Request $request, Category $category)
    {
        $request->validate([
            'product_ids' => 'required|array',
            'product_ids.*' => 'exists:products,id',
            'is_primary' => 'boolean'
        ]);

        $this->categoryImportService->assignProductsToCategory(
            $category,
            $request->product_ids,
            $request->is_primary ?? false
        );

        return response()->json([
            'message' => 'Products assigned to category successfully.'
        ]);
    }

    public function removeProducts(Request $request, Category $category)
    {
        $request->validate([
            'product_ids' => 'required|array',
            'product_ids.*' => 'exists:products,id'
        ]);

        $this->categoryImportService->removeProductsFromCategory(
            $category,
            $request->product_ids
        );

        return response()->json([
            'message' => 'Products removed from category successfully.'
        ]);
    }

    public function hierarchy(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $hierarchy = $this->categoryImportService->getFullCategoryHierarchy(
            $organizationId,
            $shopId,
            $request->get('include_products', false)
        );

        return Inertia::render('Shop/Categories/Hierarchy', [
            'hierarchy' => $hierarchy,
            'stats' => $this->categoryImportService->getHierarchyStats($hierarchy)
        ]);
    }
}