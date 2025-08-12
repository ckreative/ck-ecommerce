import { Head } from '@inertiajs/react';
import ShopLayout from '@/Layouts/ShopLayout';
import { DashboardTemplate, TableTemplate } from '@/templates';
import { Badge, Button } from '@/components/registry';
import { 
  ShoppingBagIcon, 
  ShoppingCartIcon, 
  UsersIcon, 
  CreditCardIcon 
} from '@heroicons/react/20/solid'
import type { ColumnDefinition } from '@/templates/types';

interface ShopDashboardProps {
    organization: any;
    shop: any;
    stats?: any;
    recentOrders?: any[];
    topProducts?: any[];
}

export default function ShopDashboard({ organization, shop, stats = {}, recentOrders = [], topProducts = [] }: ShopDashboardProps) {
    const dashboardStats = [
        {
            title: 'Total Revenue',
            value: `$${stats.total_revenue || '0'}`,
            change: stats.revenue_change || '+12.5%',
            trend: 'up' as const,
            icon: <CreditCardIcon className="h-5 w-5 text-zinc-400" />
        },
        {
            title: 'Total Orders',
            value: stats.total_orders || 0,
            change: stats.orders_change || '+8.2%',
            trend: 'up' as const,
            icon: <ShoppingCartIcon className="h-5 w-5 text-zinc-400" />
        },
        {
            title: 'Active Products',
            value: stats.active_products || 0,
            change: stats.products_change || '+4',
            trend: 'up' as const,
            icon: <ShoppingBagIcon className="h-5 w-5 text-zinc-400" />
        },
        {
            title: 'Customers',
            value: stats.total_customers || 0,
            change: stats.customers_change || '+15.3%',
            trend: 'up' as const,
            icon: <UsersIcon className="h-5 w-5 text-zinc-400" />
        }
    ];

    const quickActions = [
        {
            label: 'Add Product',
            description: 'List a new product',
            href: `/org/${organization.id}/shop/${shop.id}/products/create`,
            variant: 'primary' as const
        },
        {
            label: `Process Orders (${stats.pending_orders || 0} pending)`,
            description: 'Review pending orders',
            href: `/org/${organization.id}/shop/${shop.id}/orders?status=pending`,
            variant: 'secondary' as const
        },
        {
            label: 'View Analytics',
            description: 'Check performance',
            href: `/org/${organization.id}/shop/${shop.id}/analytics`,
            variant: 'secondary' as const
        },
        {
            label: 'Shop Settings',
            description: 'Configure shop',
            href: `/org/${organization.id}/shop/${shop.id}/settings`,
            variant: 'secondary' as const
        }
    ];

    // Define columns for recent orders table
    const recentOrdersColumns: ColumnDefinition[] = [
        {
            key: 'order_number',
            label: 'Order ID',
            render: (value) => `#${value}`
        },
        {
            key: 'customer_name',
            label: 'Customer'
        },
        {
            key: 'total',
            label: 'Total',
            render: (value) => `$${value}`
        },
        {
            key: 'status',
            label: 'Status',
            render: (value) => (
                <Badge color={getOrderStatusVariant(value)}>
                    {value}
                </Badge>
            )
        },
        {
            key: 'actions',
            label: 'Actions',
            align: 'right',
            render: (_, row) => (
                <Button variant="ghost" href={`/org/${organization.id}/shop/${shop.id}/orders/${row.id}`}>
                    View
                </Button>
            )
        }
    ];

    // Define columns for top products table
    const topProductsColumns: ColumnDefinition[] = [
        {
            key: 'name',
            label: 'Product',
            render: (value, row) => (
                <div data-cell="product-name">
                    {row.image && (
                        <img data-element="product-image" src={row.image} alt={row.name} />
                    )}
                    <div>
                        <div>{row.name}</div>
                        {row.sku && <div data-text="product-sku">{row.sku}</div>}
                    </div>
                </div>
            )
        },
        {
            key: 'sales_count',
            label: 'Sales',
            align: 'center'
        },
        {
            key: 'revenue',
            label: 'Revenue',
            render: (value) => `$${value}`
        },
        {
            key: 'actions',
            label: 'Actions',
            align: 'right',
            render: (_, row) => (
                <Button variant="ghost" href={`/org/${organization.id}/shop/${shop.id}/products/${row.id}/edit`}>
                    Edit
                </Button>
            )
        }
    ];

    // Create content with proper TableTemplate components
    const content = (
        <div data-layout="dashboard-content">
            <div data-slot="recent-orders">
                <TableTemplate
                    title="Recent Orders"
                    data={recentOrders.map(order => ({
                        ...order,
                        _rowHref: `/org/${organization.id}/shop/${shop.id}/orders/${order.id}`,
                        _rowTitle: `View order #${order.order_number}`
                    }))}
                    columns={recentOrdersColumns}
                    actions={[
                        {
                            label: 'View All Orders',
                            href: `/org/${organization.id}/shop/${shop.id}/orders`,
                            variant: 'outline'
                        }
                    ]}
                />
            </div>
            
            <div data-slot="top-products">
                <TableTemplate
                    title="Top Products"
                    data={topProducts.map(product => ({
                        ...product,
                        _rowHref: `/org/${organization.id}/shop/${shop.id}/products/${product.id}`,
                        _rowTitle: `View product ${product.name}`
                    }))}
                    columns={topProductsColumns}
                    actions={[
                        {
                            label: 'View All Products',
                            href: `/org/${organization.id}/shop/${shop.id}/products`,
                            variant: 'outline'
                        }
                    ]}
                />
            </div>
        </div>
    );

    return (
        <ShopLayout organization={organization} shop={shop}>
            <Head title={`${shop.name} Dashboard`} />
            
            <DashboardTemplate
                title={`${shop.name} Dashboard`}
                description={`${shop.type === 'mini-shop' ? 'Mini Shop' : 'Shop'} • ${shop.currency} • ${shop.timezone}`}
                stats={dashboardStats}
                content={content}
                actions={quickActions}
            />
        </ShopLayout>
    );
}

function getOrderStatusVariant(status: string): string {
    const variants: Record<string, string> = {
        pending: 'amber',
        processing: 'blue',
        shipped: 'blue',
        delivered: 'lime',
        cancelled: 'pink'
    };
    return variants[status] || 'zinc';
}