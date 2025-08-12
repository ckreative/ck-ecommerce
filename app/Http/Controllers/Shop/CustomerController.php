<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Services\CustomerService;
use App\DTOs\CustomerDTO;
use App\Http\Requests\Shop\CustomerRequest;
use App\Http\Requests\Shop\CustomerArchiveRequest;
use App\Http\Resources\Shop\CustomerResource;
use App\Http\Resources\Shop\CustomerCollection;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function __construct(
        protected CustomerService $customerService
    ) {}

    public function index(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $customers = $this->customerService->getShopCustomers(
            organizationId: $organizationId,
            shopId: $shopId,
            filters: $request->only(['segment', 'status', 'archived', 'search']),
            perPage: $request->get('per_page', 15)
        );

        return Inertia::render('Shop/Customers/Index', [
            'customers' => new CustomerCollection($customers),
            'filters' => $request->only(['segment', 'status', 'archived', 'search']),
            'stats' => $this->customerService->getCustomerStats($organizationId, $shopId),
            'segments' => $this->customerService->getSegmentBreakdown($organizationId, $shopId)
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Shop/Customers/Create');
    }

    public function store(CustomerRequest $request)
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $customerDTO = CustomerDTO::fromRequest($request, $organizationId, $shopId);
        $customer = $this->customerService->createCustomer($customerDTO);

        return redirect()
            ->route('shop.customers.index', $shopId)
            ->with('success', 'Customer created successfully.');
    }

    public function show(Request $request, Customer $customer): Response
    {
        $customer->load(['orders.items', 'archivedBy']);

        return Inertia::render('Shop/Customers/Show', [
            'customer' => new CustomerResource($customer),
            'recentOrders' => $this->customerService->getRecentOrders($customer, 10),
            'orderHistory' => $this->customerService->getOrderHistory($customer),
            'recommendations' => $this->customerService->getProductRecommendations($customer)
        ]);
    }

    public function edit(Request $request, Customer $customer): Response
    {
        return Inertia::render('Shop/Customers/Edit', [
            'customer' => new CustomerResource($customer)
        ]);
    }

    public function update(CustomerRequest $request, Customer $customer)
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $customerDTO = CustomerDTO::fromRequest($request, $organizationId, $shopId);
        $this->customerService->updateCustomer($customer, $customerDTO);

        return redirect()
            ->route('shop.customers.show', [$shopId, $customer])
            ->with('success', 'Customer updated successfully.');
    }

    public function archive(CustomerArchiveRequest $request, Customer $customer)
    {
        $this->customerService->archiveCustomer($customer, $request->reason);

        return response()->json([
            'message' => 'Customer archived successfully.',
            'customer' => new CustomerResource($customer->fresh())
        ]);
    }

    public function restore(Request $request, Customer $customer)
    {
        $this->customerService->restoreCustomer($customer);

        return response()->json([
            'message' => 'Customer restored successfully.',
            'customer' => new CustomerResource($customer->fresh())
        ]);
    }

    public function segments(Request $request): Response
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $segmentData = $this->customerService->getDetailedSegmentAnalysis(
            $organizationId,
            $shopId,
            $request->only(['date_range'])
        );

        return Inertia::render('Shop/Customers/Segments', [
            'segmentData' => $segmentData,
            'dateRange' => $request->only(['date_range'])
        ]);
    }

    public function updateSegments(Request $request)
    {
        $shopId = $request->route('shop');
        $organizationId = auth()->user()->organizations()->first()->id;

        $this->customerService->recalculateAllSegments($organizationId, $shopId);

        return response()->json([
            'message' => 'Customer segments updated successfully.'
        ]);
    }
}