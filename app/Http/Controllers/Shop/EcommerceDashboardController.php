<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Order;
use App\Models\Customer;
use App\Models\Design;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class EcommerceDashboardController extends Controller
{
    public function index(Request $request)
    {
        $shopId = $request->user()->currentShop?->id;
        
        if (!$shopId) {
            return redirect()->route('shop.select');
        }

        $stats = $this->getStats($shopId);
        $recentOrders = $this->getRecentOrders($shopId);
        $topProducts = $this->getTopProducts($shopId);
        $recentCustomers = $this->getRecentCustomers($shopId);

        return Inertia::render('Shop/EcommerceDashboard', [
            'stats' => $stats,
            'recentOrders' => $recentOrders,
            'topProducts' => $topProducts,
            'recentCustomers' => $recentCustomers
        ]);
    }

    private function getStats($shopId)
    {
        $products = Product::where('shop_id', $shopId);
        $orders = Order::where('shop_id', $shopId);
        $customers = Customer::where('shop_id', $shopId);
        $designs = Design::whereHas('products', function ($q) use ($shopId) {
            $q->where('shop_id', $shopId);
        });

        $totalRevenue = $orders->sum('total_amount');
        $totalCommissions = $orders->sum('commission_amount');
        $pendingCommissions = OrderItem::whereHas('order', function ($q) use ($shopId) {
            $q->where('shop_id', $shopId);
        })->where('commission_status', 'pending')->sum('commission_amount');

        return [
            'totalProducts' => $products->count(),
            'activeProducts' => $products->where('status', 'active')->count(),
            'archivedProducts' => $products->where('status', 'archived')->count(),
            'totalOrders' => $orders->count(),
            'pendingOrders' => $orders->whereNull('reviewed_at')->count(),
            'totalCustomers' => $customers->count(),
            'activeCustomers' => $customers->where('status', 'active')->count(),
            'totalRevenue' => round($totalRevenue, 2),
            'totalCommissions' => round($totalCommissions, 2),
            'pendingCommissions' => round($pendingCommissions, 2),
            'totalDesigns' => $designs->count(),
            'approvedDesigns' => $designs->where('status', 'approved')->count()
        ];
    }

    private function getRecentOrders($shopId)
    {
        return Order::where('shop_id', $shopId)
            ->with('customer:id,name')
            ->latest()
            ->take(5)
            ->get()
            ->map(function ($order) {
                return [
                    'id' => $order->id,
                    'orderNumber' => $order->order_number,
                    'customerName' => $order->customer->name ?? 'Guest',
                    'totalAmount' => $order->total_amount,
                    'status' => $order->status,
                    'createdAt' => $order->created_at->diffForHumans()
                ];
            });
    }

    private function getTopProducts($shopId)
    {
        return Product::where('shop_id', $shopId)
            ->where('status', 'active')
            ->withCount('orderItems')
            ->with(['orderItems' => function ($query) {
                $query->select('product_id', DB::raw('SUM(line_total) as revenue'))
                    ->groupBy('product_id');
            }])
            ->orderBy('order_items_count', 'desc')
            ->take(5)
            ->get()
            ->map(function ($product) {
                $revenue = $product->orderItems->sum('revenue') ?? 0;
                return [
                    'id' => $product->id,
                    'name' => $product->name,
                    'sales' => $product->order_items_count,
                    'revenue' => $revenue,
                    'stock' => $product->quantity ?? 0
                ];
            });
    }

    private function getRecentCustomers($shopId)
    {
        return Customer::where('shop_id', $shopId)
            ->where('status', '!=', 'archived')
            ->latest()
            ->take(8)
            ->get()
            ->map(function ($customer) {
                return [
                    'id' => $customer->id,
                    'name' => $customer->name,
                    'email' => $customer->email,
                    'segment' => $customer->segment,
                    'lifetimeValue' => $customer->lifetime_value
                ];
            });
    }
}