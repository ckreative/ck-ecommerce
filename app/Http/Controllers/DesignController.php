<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Design;
use App\Models\Product;
use App\Http\Requests\DesignStoreRequest;
use App\Http\Requests\DesignUpdateRequest;
use App\Http\Requests\DesignAssociateRequest;
use App\Http\Resources\Design\DesignResource;
use App\Http\Resources\Design\DesignCollection;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class DesignController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth');
    }

    /**
     * Display a listing of designs.
     */
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Design::class);

        $query = Design::query();

        // Apply scope based on user permissions
        if (!auth()->user()->isSuperAdmin() && !auth()->user()->hasPermission('designs.manage_all')) {
            if (auth()->user()->hasPermission('designs.manage_own')) {
                $query->where('designer_id', auth()->id());
            } else {
                // Filter by user's organization access
                $organizationIds = auth()->user()->organizations()->pluck('organizations.id');
                $query->whereIn('organization_id', $organizationIds);
            }
        }

        // Apply filters
        if ($request->filled('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhereJsonContains('tags', $search);
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->get('status'));
        }

        if ($request->filled('designer_id')) {
            $query->where('designer_id', $request->get('designer_id'));
        }

        if ($request->filled('organization_id')) {
            $query->where('organization_id', $request->get('organization_id'));
        }

        if ($request->filled('license_type')) {
            $query->where('license_type', $request->get('license_type'));
        }

        // Load relationships
        $query->with(['designer:id,name,email', 'organization:id,name']);

        // Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Pagination
        $perPage = min($request->get('per_page', 15), 100);
        $designs = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => new DesignCollection($designs),
            'meta' => [
                'total' => $designs->total(),
                'per_page' => $designs->perPage(),
                'current_page' => $designs->currentPage(),
                'last_page' => $designs->lastPage(),
            ],
        ]);
    }

    /**
     * Store a newly created design.
     */
    public function store(DesignStoreRequest $request): JsonResponse
    {
        Gate::authorize('create', Design::class);

        $validated = $request->validated();
        
        // Handle file upload
        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $fileName = time() . '_' . $file->getClientOriginalName();
            $filePath = $file->storeAs('designs', $fileName, 'public');
            
            $validated['file_path'] = $filePath;
            $validated['file_type'] = $file->getClientOriginalExtension();
            $validated['file_size'] = $file->getSize();
            $validated['mime_type'] = $file->getMimeType();

            // Generate thumbnail if it's an image
            if (str_starts_with($file->getMimeType(), 'image/')) {
                $validated['thumbnail_path'] = $this->generateThumbnail($filePath);
            }
        }

        // Set designer and organization
        $validated['designer_id'] = auth()->id();
        
        if (!isset($validated['organization_id'])) {
            $validated['organization_id'] = auth()->user()->currentOrganization->id ??
                auth()->user()->organizations()->first()->id;
        }

        // Set default status
        $validated['status'] = $validated['status'] ?? 'draft';

        $design = Design::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Design uploaded successfully.',
            'data' => new DesignResource($design->load(['designer', 'organization'])),
        ], 201);
    }

    /**
     * Display the specified design.
     */
    public function show(Request $request, Design $design): JsonResponse
    {
        Gate::authorize('view', $design);

        $design->load([
            'designer:id,name,email',
            'organization:id,name',
            'products:id,name,status',
            'approvedBy:id,name',
        ]);

        return response()->json([
            'success' => true,
            'data' => new DesignResource($design),
        ]);
    }

    /**
     * Update the specified design.
     */
    public function update(DesignUpdateRequest $request, Design $design): JsonResponse
    {
        Gate::authorize('update', $design);

        $validated = $request->validated();

        // Handle file upload if provided
        if ($request->hasFile('file')) {
            // Delete old file
            if ($design->file_path) {
                Storage::disk('public')->delete($design->file_path);
                if ($design->thumbnail_path) {
                    Storage::disk('public')->delete($design->thumbnail_path);
                }
            }

            $file = $request->file('file');
            $fileName = time() . '_' . $file->getClientOriginalName();
            $filePath = $file->storeAs('designs', $fileName, 'public');
            
            $validated['file_path'] = $filePath;
            $validated['file_type'] = $file->getClientOriginalExtension();
            $validated['file_size'] = $file->getSize();
            $validated['mime_type'] = $file->getMimeType();

            // Generate thumbnail if it's an image
            if (str_starts_with($file->getMimeType(), 'image/')) {
                $validated['thumbnail_path'] = $this->generateThumbnail($filePath);
            }
        }

        $design->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Design updated successfully.',
            'data' => new DesignResource($design->load(['designer', 'organization'])),
        ]);
    }

    /**
     * Associate design with products.
     */
    public function associateWithProduct(DesignAssociateRequest $request, Design $design): JsonResponse
    {
        Gate::authorize('associateWithProduct', $design);

        $validated = $request->validated();
        $productIds = $validated['product_ids'];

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

        // Check if design is approved
        if ($design->status !== 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Only approved designs can be associated with products.',
            ], 422);
        }

        // Associate design with products
        foreach ($accessibleProducts as $product) {
            $product->designs()->syncWithoutDetaching([
                $design->id => [
                    'commission_percentage' => $validated['commission_percentage'] ?? $design->commission_percentage,
                    'flat_fee' => $validated['flat_fee'] ?? $design->flat_fee,
                    'commission_type' => $validated['commission_type'] ?? $design->commission_type,
                    'is_primary' => $validated['is_primary'] ?? false,
                    'position' => $validated['position'] ?? 1,
                    'placement' => $validated['placement'] ?? 'front',
                    'customization_options' => $validated['customization_options'] ?? null,
                    'associated_at' => now(),
                    'associated_by' => auth()->id(),
                ]
            ]);
        }

        // Update design usage count
        $design->updateEarnings();

        return response()->json([
            'success' => true,
            'message' => 'Design successfully associated with products.',
            'data' => [
                'design' => new DesignResource($design->load('products')),
                'associated_products_count' => $accessibleProducts->count(),
            ],
        ]);
    }

    /**
     * Generate thumbnail for image files.
     */
    private function generateThumbnail(string $filePath): ?string
    {
        try {
            $fullPath = storage_path('app/public/' . $filePath);
            $thumbnailPath = 'designs/thumbnails/' . pathinfo($filePath, PATHINFO_FILENAME) . '_thumb.jpg';
            $fullThumbnailPath = storage_path('app/public/' . $thumbnailPath);

            // Create thumbnails directory if it doesn't exist
            if (!file_exists(dirname($fullThumbnailPath))) {
                mkdir(dirname($fullThumbnailPath), 0755, true);
            }

            // Create thumbnail using GD library
            $imageInfo = getimagesize($fullPath);
            if ($imageInfo === false) {
                return null;
            }

            $originalWidth = $imageInfo[0];
            $originalHeight = $imageInfo[1];
            $thumbnailWidth = 300;
            $thumbnailHeight = 300;

            // Calculate aspect ratio
            $aspectRatio = $originalWidth / $originalHeight;
            if ($thumbnailWidth / $thumbnailHeight > $aspectRatio) {
                $thumbnailWidth = $thumbnailHeight * $aspectRatio;
            } else {
                $thumbnailHeight = $thumbnailWidth / $aspectRatio;
            }

            $thumbnailImage = imagecreatetruecolor($thumbnailWidth, $thumbnailHeight);

            switch ($imageInfo[2]) {
                case IMAGETYPE_JPEG:
                    $sourceImage = imagecreatefromjpeg($fullPath);
                    break;
                case IMAGETYPE_PNG:
                    $sourceImage = imagecreatefrompng($fullPath);
                    break;
                case IMAGETYPE_GIF:
                    $sourceImage = imagecreatefromgif($fullPath);
                    break;
                default:
                    return null;
            }

            imagecopyresampled(
                $thumbnailImage, $sourceImage,
                0, 0, 0, 0,
                $thumbnailWidth, $thumbnailHeight,
                $originalWidth, $originalHeight
            );

            imagejpeg($thumbnailImage, $fullThumbnailPath, 80);
            imagedestroy($sourceImage);
            imagedestroy($thumbnailImage);

            return $thumbnailPath;
        } catch (\Exception $e) {
            return null;
        }
    }
}
