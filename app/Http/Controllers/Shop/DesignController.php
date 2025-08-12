<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Design;
use App\Services\DesignService;
use App\DTOs\DesignDTO;
use App\Http\Requests\Shop\DesignRequest;
use App\Http\Requests\Shop\DesignApprovalRequest;
use App\Http\Resources\Shop\DesignResource;
use App\Http\Resources\Shop\DesignCollection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DesignController extends Controller
{
    public function __construct(
        protected DesignService $designService
    ) {}

    public function index(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $designs = $this->designService->getShopDesigns(
            organizationId: $organizationId,
            shopId: $shopId,
            filters: $request->only(['status', 'approval_status', 'designer_id', 'search']),
            perPage: $request->get('per_page', 12)
        );

        return Inertia::render('Shop/Designs/Index', [
            'designs' => new DesignCollection($designs),
            'filters' => $request->only(['status', 'approval_status', 'designer_id', 'search']),
            'stats' => $this->designService->getDesignStats($organizationId, $shopId),
            'designers' => $this->designService->getActiveDesigners($organizationId, $shopId),
            'approvalQueue' => $this->designService->getApprovalQueue($organizationId, $shopId)
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Shop/Designs/Create', [
            'categories' => $this->designService->getDesignCategories(),
            'commissionRates' => $this->designService->getCommissionRateOptions()
        ]);
    }

    public function store(DesignRequest $request)
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $designDTO = DesignDTO::fromRequest($request, $organizationId, $shopId);
        $design = $this->designService->createDesign($designDTO);

        return redirect()
            ->route('shop.designs.show', [$shopId, $design])
            ->with('success', 'Design uploaded successfully and is pending approval.');
    }

    public function show(Request $request, Design $design): Response
    {
        $design->load([
            'designer',
            'products.pivot',
            'orderItems',
            'approvedBy',
            'rejectedBy'
        ]);

        return Inertia::render('Shop/Designs/Show', [
            'design' => new DesignResource($design),
            'earnings' => $this->designService->getDesignEarnings($design),
            'productUsage' => $this->designService->getProductUsage($design),
            'approvalHistory' => $this->designService->getApprovalHistory($design)
        ]);
    }

    public function edit(Request $request, Design $design): Response
    {
        return Inertia::render('Shop/Designs/Edit', [
            'design' => new DesignResource($design),
            'categories' => $this->designService->getDesignCategories(),
            'commissionRates' => $this->designService->getCommissionRateOptions()
        ]);
    }

    public function update(DesignRequest $request, Design $design)
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $designDTO = DesignDTO::fromRequest($request, $organizationId, $shopId);
        $this->designService->updateDesign($design, $designDTO);

        return redirect()
            ->route('shop.designs.show', [$shopId, $design])
            ->with('success', 'Design updated successfully.');
    }

    public function approve(DesignApprovalRequest $request, Design $design)
    {
        $this->designService->approveDesign(
            design: $design,
            notes: $request->approval_notes,
            commissionRate: $request->commission_rate,
            approvedBy: auth()->id()
        );

        return response()->json([
            'message' => 'Design approved successfully.',
            'design' => new DesignResource($design->fresh(['designer', 'approvedBy']))
        ]);
    }

    public function reject(DesignApprovalRequest $request, Design $design)
    {
        $this->designService->rejectDesign(
            design: $design,
            reason: $request->rejection_reason,
            notes: $request->approval_notes,
            rejectedBy: auth()->id()
        );

        return response()->json([
            'message' => 'Design rejected.',
            'design' => new DesignResource($design->fresh(['designer', 'rejectedBy']))
        ]);
    }

    public function earnings(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $earningsData = $this->designService->getEarningsReport(
            organizationId: $organizationId,
            shopId: $shopId,
            dateRange: $request->only(['start_date', 'end_date']),
            designerId: $request->get('designer_id')
        );

        return Inertia::render('Shop/Designs/Earnings', [
            'earningsData' => $earningsData,
            'dateRange' => $request->only(['start_date', 'end_date']),
            'designers' => $this->designService->getActiveDesigners($organizationId, $shopId),
            'topEarningDesigns' => $this->designService->getTopEarningDesigns($organizationId, $shopId, 10)
        ]);
    }

    public function bulkApprove(Request $request)
    {
        $request->validate([
            'design_ids' => 'required|array',
            'design_ids.*' => 'exists:designs,id',
            'commission_rate' => 'nullable|numeric|between:0,50',
            'approval_notes' => 'nullable|string|max:1000'
        ]);

        $this->designService->bulkApproveDesigns(
            $request->design_ids,
            $request->commission_rate,
            $request->approval_notes
        );

        return response()->json([
            'message' => count($request->design_ids) . ' designs approved successfully.'
        ]);
    }

    public function bulkReject(Request $request)
    {
        $request->validate([
            'design_ids' => 'required|array',
            'design_ids.*' => 'exists:designs,id',
            'rejection_reason' => 'required|string|max:500',
            'approval_notes' => 'nullable|string|max:1000'
        ]);

        $this->designService->bulkRejectDesigns(
            $request->design_ids,
            $request->rejection_reason,
            $request->approval_notes
        );

        return response()->json([
            'message' => count($request->design_ids) . ' designs rejected.'
        ]);
    }
}