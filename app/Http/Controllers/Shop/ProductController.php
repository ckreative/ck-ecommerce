<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Services\ProductService;
use App\DTOs\ProductDTO;
use App\Http\Requests\Shop\ProductRequest;
use App\Http\Requests\Shop\ProductArchiveRequest;
use App\Http\Resources\Shop\ProductResource;
use App\Http\Resources\Shop\ProductCollection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function __construct(
        protected ProductService $productService
    ) {}

    public function index(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $products = $this->productService->getShopProducts(
            organizationId: $organizationId,
            shopId: $shopId,
            filters: $request->only(['status', 'archived', 'search', 'category']),
            perPage: $request->get('per_page', 15)
        );

        return Inertia::render('Shop/Products/Index', [
            'products' => new ProductCollection($products),
            'filters' => $request->only(['status', 'archived', 'search', 'category']),
            'stats' => $this->productService->getProductStats($organizationId, $shopId)
        ]);
    }

    public function create(Request $request): Response
    {
        $shopId = $request->route('shop');
        
        return Inertia::render('Shop/Products/Create', [
            'categories' => $this->productService->getAvailableCategories($shopId),
            'designs' => $this->productService->getAvailableDesigns($shopId)
        ]);
    }

    public function store(ProductRequest $request)
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $productDTO = ProductDTO::fromRequest($request, $organizationId, $shopId);
        $product = $this->productService->createProduct($productDTO);

        return redirect()
            ->route('shop.products.index', $shopId)
            ->with('success', 'Product created successfully.');
    }

    public function show(Request $request, Product $product)
    {
        return new ProductResource($product->load(['categories', 'designs', 'orderItems']));
    }

    public function edit(Request $request, Product $product): Response
    {
        $shopId = $request->route('shop');
        
        return Inertia::render('Shop/Products/Edit', [
            'product' => new ProductResource($product->load(['categories', 'designs'])),
            'categories' => $this->productService->getAvailableCategories($shopId),
            'designs' => $this->productService->getAvailableDesigns($shopId)
        ]);
    }

    public function update(ProductRequest $request, Product $product)
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $productDTO = ProductDTO::fromRequest($request, $organizationId, $shopId);
        $this->productService->updateProduct($product, $productDTO);

        return redirect()
            ->route('shop.products.index', $shopId)
            ->with('success', 'Product updated successfully.');
    }

    public function archive(ProductArchiveRequest $request, Product $product)
    {
        $this->productService->archiveProduct($product, $request->reason);

        return response()->json([
            'message' => 'Product archived successfully.',
            'product' => new ProductResource($product->fresh())
        ]);
    }

    public function restore(Request $request, Product $product)
    {
        $this->productService->restoreProduct($product);

        return response()->json([
            'message' => 'Product restored successfully.',
            'product' => new ProductResource($product->fresh())
        ]);
    }

    public function bulkArchive(Request $request)
    {
        $request->validate([
            'product_ids' => 'required|array',
            'product_ids.*' => 'exists:products,id',
            'reason' => 'nullable|string|max:500'
        ]);

        $this->productService->bulkArchiveProducts(
            $request->product_ids,
            $request->reason
        );

        return response()->json([
            'message' => count($request->product_ids) . ' products archived successfully.'
        ]);
    }

    public function bulkRestore(Request $request)
    {
        $request->validate([
            'product_ids' => 'required|array',
            'product_ids.*' => 'exists:products,id'
        ]);

        $this->productService->bulkRestoreProducts($request->product_ids);

        return response()->json([
            'message' => count($request->product_ids) . ' products restored successfully.'
        ]);
    }
}