<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\OrderService;
use App\DTOs\OrderDTO;
use App\Http\Requests\Shop\OrderReviewRequest;
use App\Http\Resources\Shop\OrderResource;
use App\Http\Resources\Shop\OrderCollection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function __construct(
        protected OrderService $orderService
    ) {}

    public function index(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $orders = $this->orderService->getShopOrders(
            organizationId: $organizationId,
            shopId: $shopId,
            filters: $request->only(['status', 'payment_status', 'reviewed', 'search']),
            perPage: $request->get('per_page', 15)
        );

        return Inertia::render('Shop/Orders/Index', [
            'orders' => new OrderCollection($orders),
            'filters' => $request->only(['status', 'payment_status', 'reviewed', 'search']),
            'stats' => $this->orderService->getOrderStats($organizationId, $shopId),
            'commissionSummary' => $this->orderService->getCommissionSummary($organizationId, $shopId)
        ]);
    }

    public function show(Request $request, Order $order): Response
    {
        $order->load([
            'customer',
            'items.product',
            'items.design.designer',
            'reviewedBy'
        ]);

        return Inertia::render('Shop/Orders/Show', [
            'order' => new OrderResource($order),
            'commissionDetails' => $order->commission_details
        ]);
    }

    public function review(OrderReviewRequest $request, Order $order)
    {
        $orderDTO = OrderDTO::fromReviewRequest($request);
        $this->orderService->reviewOrder($order, $orderDTO);

        return response()->json([
            'message' => 'Order reviewed successfully.',
            'order' => new OrderResource($order->fresh(['customer', 'items', 'reviewedBy']))
        ]);
    }

    public function updateStatus(Request $request, Order $order)
    {
        $request->validate([
            'status' => 'required|in:pending,processing,shipped,delivered,cancelled',
            'notes' => 'nullable|string|max:1000',
            'tracking_number' => 'nullable|string|max:100'
        ]);

        $this->orderService->updateOrderStatus(
            $order,
            $request->status,
            $request->notes,
            $request->tracking_number
        );

        return response()->json([
            'message' => 'Order status updated successfully.',
            'order' => new OrderResource($order->fresh())
        ]);
    }

    public function commission(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $commissionData = $this->orderService->getCommissionReport(
            organizationId: $organizationId,
            shopId: $shopId,
            dateRange: $request->only(['start_date', 'end_date']),
            designerId: $request->get('designer_id')
        );

        return Inertia::render('Shop/Orders/Commission', [
            'commissionData' => $commissionData,
            'dateRange' => $request->only(['start_date', 'end_date']),
            'designers' => $this->orderService->getActiveDesigners($shopId)
        ]);
    }

    public function bulkReview(Request $request)
    {
        $request->validate([
            'order_ids' => 'required|array',
            'order_ids.*' => 'exists:orders,id',
            'status' => 'required|in:processing,cancelled',
            'notes' => 'nullable|string|max:1000'
        ]);

        $this->orderService->bulkReviewOrders(
            $request->order_ids,
            $request->status,
            $request->notes
        );

        return response()->json([
            'message' => count($request->order_ids) . ' orders reviewed successfully.'
        ]);
    }
}