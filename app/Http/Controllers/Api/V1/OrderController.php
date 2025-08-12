<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Order\OrderResource;
use App\Http\Resources\Order\OrderCollection;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class OrderController extends Controller
{
    public function __construct()
    {
        $this->middleware('can:orders.view')->only(['index', 'show']);
        $this->middleware('can:orders.review')->only(['review']);
    }

    public function index(Request $request): OrderCollection
    {
        $query = Order::query()
            ->with([
                'organization', 
                'shop', 
                'customer',
                'items.product',
                'items.design.designer',
                'reviewedBy'
            ]);

        // Filter by organization if provided
        if ($request->has('organization_id')) {
            $query->where('organization_id', $request->organization_id);
        }

        // Filter by shop if provided
        if ($request->has('shop_id')) {
            $query->where('shop_id', $request->shop_id);
        }

        // Filter by customer if provided
        if ($request->has('customer_id')) {
            $query->where('customer_id', $request->customer_id);
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by payment status
        if ($request->has('payment_status')) {
            $query->where('payment_status', $request->payment_status);
        }

        // Filter by fulfillment status
        if ($request->has('fulfillment_status')) {
            $query->where('fulfillment_status', $request->fulfillment_status);
        }

        // Filter by review status
        if ($request->has('reviewed')) {
            if ($request->boolean('reviewed')) {
                $query->whereNotNull('reviewed_at');
            } else {
                $query->whereNull('reviewed_at');
            }
        }

        // Filter by date range
        if ($request->has('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }

        if ($request->has('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }

        // Filter by commission presence
        if ($request->has('has_commission')) {
            if ($request->boolean('has_commission')) {
                $query->where('commission_amount', '>', 0);
            } else {
                $query->where('commission_amount', '=', 0);
            }
        }

        // Search by order number or customer details
        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'ILIKE', "%{$search}%")
                  ->orWhereHas('customer', function ($customerQuery) use ($search) {
                      $customerQuery->where('name', 'ILIKE', "%{$search}%")
                                  ->orWhere('email', 'ILIKE', "%{$search}%");
                  });
            });
        }

        // Sort
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        
        $allowedSortFields = [
            'created_at', 
            'order_number', 
            'status', 
            'payment_status', 
            'fulfillment_status',
            'total_amount',
            'commission_amount',
            'reviewed_at'
        ];

        if (in_array($sortBy, $allowedSortFields)) {
            $query->orderBy($sortBy, $sortOrder);
        }

        $orders = $query->paginate($request->get('per_page', 15));

        return new OrderCollection($orders);
    }

    public function show(Order $order): JsonResponse
    {
        $this->authorize('view', $order);

        $order->load([
            'organization:id,name,slug',
            'shop:id,name,slug',
            'customer:id,name,email,phone',
            'items.product:id,name,sku,price',
            'items.design:id,name,commission_type,commission_percentage,flat_fee',
            'items.design.designer:id,name,email',
            'reviewedBy:id,name,email'
        ]);

        return response()->json([
            'success' => true,
            'data' => new OrderResource($order),
        ]);
    }

    public function review(Order $order, Request $request): JsonResponse
    {
        $this->authorize('update', $order);

        $request->validate([
            'notes' => 'nullable|string|max:1000',
            'status' => 'nullable|in:processing,shipped,cancelled'
        ]);

        // Mark order as reviewed
        $order->markAsReviewed(auth()->id());

        // Add notes if provided
        if ($request->filled('notes')) {
            $notes = $order->admin_notes ?? [];
            $notes[] = [
                'type' => 'review',
                'notes' => $request->notes,
                'user_id' => auth()->id(),
                'user_name' => auth()->user()->name,
                'timestamp' => now()->toISOString()
            ];
            $order->admin_notes = $notes;
        }

        // Update status if provided
        if ($request->filled('status')) {
            $order->status = $request->status;
        }

        $order->save();

        // Recalculate commission if needed
        $order->calculateCommission();

        $order->load([
            'organization:id,name',
            'shop:id,name',
            'customer:id,name,email',
            'items.product:id,name',
            'items.design:id,name',
            'items.design.designer:id,name',
            'reviewedBy:id,name,email'
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Order reviewed successfully.',
            'data' => new OrderResource($order),
        ]);
    }
}