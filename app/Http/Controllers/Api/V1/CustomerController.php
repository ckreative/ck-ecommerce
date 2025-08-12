<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CustomerRequest;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CustomerController extends Controller
{
    /**
     * Display a listing of customers.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Customer::class);

        $query = Customer::query()->with(['orders' => function ($query) {
            $query->latest()->limit(3);
        }]);

        // Search functionality
        if ($request->filled('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        // Filter by email verification status
        if ($request->filled('verified')) {
            $verified = filter_var($request->get('verified'), FILTER_VALIDATE_BOOLEAN);
            if ($verified) {
                $query->whereNotNull('email_verified_at');
            } else {
                $query->whereNull('email_verified_at');
            }
        }

        // Sort options
        $sortField = $request->get('sort', 'created_at');
        $sortDirection = $request->get('direction', 'desc');
        $allowedSortFields = ['name', 'email', 'phone', 'created_at', 'updated_at'];
        
        if (in_array($sortField, $allowedSortFields)) {
            $query->orderBy($sortField, $sortDirection);
        }

        $perPage = min($request->get('per_page', 15), 100);
        $customers = $query->paginate($perPage);

        return CustomerResource::collection($customers);
    }

    /**
     * Store a newly created customer.
     */
    public function store(CustomerRequest $request): CustomerResource
    {
        $this->authorize('create', Customer::class);

        $customer = Customer::create($request->validated());

        $customer->load(['orders' => function ($query) {
            $query->latest()->limit(3);
        }]);

        return new CustomerResource($customer);
    }

    /**
     * Display the specified customer.
     */
    public function show(Customer $customer): CustomerResource
    {
        $this->authorize('view', $customer);

        $customer->load([
            'orders' => function ($query) {
                $query->latest()->with(['items.product']);
            }
        ]);

        return new CustomerResource($customer);
    }

    /**
     * Update the specified customer.
     */
    public function update(CustomerRequest $request, Customer $customer): CustomerResource
    {
        $this->authorize('update', $customer);

        $customer->update($request->validated());

        $customer->load(['orders' => function ($query) {
            $query->latest()->limit(3);
        }]);

        return new CustomerResource($customer);
    }

    /**
     * Get customer statistics.
     */
    public function stats(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Customer::class);

        $stats = [
            'total_customers' => Customer::count(),
            'new_customers_today' => Customer::whereDate('created_at', today())->count(),
            'new_customers_this_week' => Customer::whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()])->count(),
            'new_customers_this_month' => Customer::whereMonth('created_at', now()->month)->count(),
            'verified_customers' => Customer::whereNotNull('email_verified_at')->count(),
            'customers_with_orders' => Customer::has('orders')->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }

    /**
     * Get customer order history.
     */
    public function orders(Customer $customer, Request $request): JsonResponse
    {
        $this->authorize('view', $customer);

        $query = $customer->orders()->with(['items.product']);

        // Filter by status
        if ($request->filled('status')) {
            $query->where('status', $request->get('status'));
        }

        // Date range filter
        if ($request->filled('from')) {
            $query->whereDate('created_at', '>=', $request->get('from'));
        }
        if ($request->filled('to')) {
            $query->whereDate('created_at', '<=', $request->get('to'));
        }

        $perPage = min($request->get('per_page', 10), 50);
        $orders = $query->orderBy('created_at', 'desc')->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $orders,
        ]);
    }
}