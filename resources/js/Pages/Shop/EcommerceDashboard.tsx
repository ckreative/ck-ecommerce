import React from 'react'
import { Head, Link, usePage } from '@inertiajs/react'
import ShopLayout from '@/Layouts/ShopLayout'
import { Button } from '@/catalyst/button'
import { Badge } from '@/catalyst/badge'
import { 
  ShoppingBagIcon, 
  UsersIcon, 
  CurrencyDollarIcon,
  ChartBarIcon,
  ArchiveBoxIcon,
  PaintBrushIcon,
  TagIcon,
  TruckIcon
} from '@heroicons/react/24/outline'

interface DashboardProps {
  stats: {
    totalProducts: number
    activeProducts: number
    archivedProducts: number
    totalOrders: number
    pendingOrders: number
    totalCustomers: number
    activeCustomers: number
    totalRevenue: number
    totalCommissions: number
    pendingCommissions: number
    totalDesigns: number
    approvedDesigns: number
  }
  recentOrders: Array<{
    id: string
    orderNumber: string
    customerName: string
    totalAmount: number
    status: string
    createdAt: string
  }>
  topProducts: Array<{
    id: string
    name: string
    sales: number
    revenue: number
    stock: number
  }>
  recentCustomers: Array<{
    id: string
    name: string
    email: string
    segment: string
    lifetimeValue: number
  }>
}

export default function EcommerceDashboard({ stats, recentOrders, topProducts, recentCustomers }: DashboardProps) {
  const { props } = usePage()

  const statCards = [
    {
      title: 'Total Products',
      value: stats.totalProducts,
      description: `${stats.activeProducts} active, ${stats.archivedProducts} archived`,
      icon: ShoppingBagIcon,
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10'
    },
    {
      title: 'Total Orders',
      value: stats.totalOrders,
      description: `${stats.pendingOrders} pending review`,
      icon: TruckIcon,
      color: 'text-green-500',
      bgColor: 'bg-green-500/10'
    },
    {
      title: 'Customers',
      value: stats.totalCustomers,
      description: `${stats.activeCustomers} active customers`,
      icon: UsersIcon,
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10'
    },
    {
      title: 'Total Revenue',
      value: `$${stats.totalRevenue.toLocaleString()}`,
      description: 'All time revenue',
      icon: CurrencyDollarIcon,
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10'
    },
    {
      title: 'Commissions',
      value: `$${stats.totalCommissions.toLocaleString()}`,
      description: `$${stats.pendingCommissions.toLocaleString()} pending`,
      icon: ChartBarIcon,
      color: 'text-indigo-500',
      bgColor: 'bg-indigo-500/10'
    },
    {
      title: 'Designs',
      value: stats.totalDesigns,
      description: `${stats.approvedDesigns} approved`,
      icon: PaintBrushIcon,
      color: 'text-pink-500',
      bgColor: 'bg-pink-500/10'
    }
  ]

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-500/10 text-yellow-500',
      processing: 'bg-blue-500/10 text-blue-500',
      shipped: 'bg-purple-500/10 text-purple-500',
      delivered: 'bg-green-500/10 text-green-500',
      cancelled: 'bg-red-500/10 text-red-500'
    }
    return colors[status] || 'bg-zinc-500/10 text-zinc-500'
  }

  const getSegmentColor = (segment: string) => {
    const colors: Record<string, string> = {
      vip: 'bg-purple-500/10 text-purple-500',
      returning: 'bg-blue-500/10 text-blue-500',
      new: 'bg-green-500/10 text-green-500',
      at_risk: 'bg-red-500/10 text-red-500'
    }
    return colors[segment] || 'bg-zinc-500/10 text-zinc-500'
  }

  return (
    <ShopLayout>
      <Head title="E-Commerce Dashboard" />

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-zinc-100">E-Commerce Dashboard</h1>
            <p className="text-zinc-400 mt-1">Manage your products, orders, and customers</p>
          </div>
          <div className="flex gap-3">
            <Link href="/shop/products/create">
              <Button>
                <ShoppingBagIcon className="h-4 w-4 mr-2" />
                New Product
              </Button>
            </Link>
            <Link href="/shop/designs/upload">
              <Button variant="outline">
                <PaintBrushIcon className="h-4 w-4 mr-2" />
                Upload Design
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {statCards.map((stat, index) => (
            <Card key={index}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-zinc-400">
                    {stat.title}
                  </CardTitle>
                  <div className={`p-2 rounded-lg ${stat.bgColor}`}>
                    <stat.icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-zinc-100">{stat.value}</div>
                <p className="text-xs text-zinc-500 mt-1">{stat.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Orders</CardTitle>
                <Link href="/shop/orders">
                  <Button variant="ghost" size="sm">View All</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between">
                    <div className="flex-1">
                      <Link href={`/shop/orders/${order.id}`} className="text-sm font-medium text-zinc-100 hover:text-zinc-300">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-zinc-500">{order.customerName}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge className={getStatusColor(order.status)}>
                        {order.status}
                      </Badge>
                      <div className="text-right">
                        <p className="text-sm font-medium text-zinc-100">
                          ${order.totalAmount.toFixed(2)}
                        </p>
                        <p className="text-xs text-zinc-500">{order.createdAt}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Products */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Top Products</CardTitle>
                <Link href="/shop/products">
                  <Button variant="ghost" size="sm">View All</Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topProducts.map((product) => (
                  <div key={product.id} className="flex items-center justify-between">
                    <div className="flex-1">
                      <Link href={`/shop/products/${product.id}`} className="text-sm font-medium text-zinc-100 hover:text-zinc-300">
                        {product.name}
                      </Link>
                      <p className="text-xs text-zinc-500">{product.sales} sales</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-zinc-100">
                        ${product.revenue.toFixed(2)}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Customers */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Customers</CardTitle>
              <Link href="/shop/customers">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentCustomers.map((customer) => (
                <div key={customer.id} className="p-4 rounded-lg bg-zinc-900/50 border border-zinc-800">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <Link href={`/shop/customers/${customer.id}`} className="text-sm font-medium text-zinc-100 hover:text-zinc-300">
                        {customer.name}
                      </Link>
                      <p className="text-xs text-zinc-500 truncate">{customer.email}</p>
                    </div>
                    <Badge className={getSegmentColor(customer.segment)}>
                      {customer.segment}
                    </Badge>
                  </div>
                  <p className="text-sm text-zinc-400">
                    LTV: <span className="font-medium text-zinc-100">${customer.lifetimeValue.toFixed(2)}</span>
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link href="/shop/products?status=archived">
                <Button variant="outline" className="w-full">
                  <ArchiveBoxIcon className="h-4 w-4 mr-2" />
                  Archived Products
                </Button>
              </Link>
              <Link href="/shop/orders?status=pending">
                <Button variant="outline" className="w-full">
                  <TruckIcon className="h-4 w-4 mr-2" />
                  Pending Orders
                </Button>
              </Link>
              <Link href="/shop/categories/import">
                <Button variant="outline" className="w-full">
                  <TagIcon className="h-4 w-4 mr-2" />
                  Import Categories
                </Button>
              </Link>
              <Link href="/shop/designs?status=pending_approval">
                <Button variant="outline" className="w-full">
                  <PaintBrushIcon className="h-4 w-4 mr-2" />
                  Review Designs
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </ShopLayout>
  )
}