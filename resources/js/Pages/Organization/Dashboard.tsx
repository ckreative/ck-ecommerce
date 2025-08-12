import { Head } from '@inertiajs/react'
import OrganizationLayout from '@/Layouts/OrganizationLayout'
import { DashboardTemplate, TableTemplate } from '@/templates'
import { 
  Badge, 
  Button, 
  StatGrid,
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/registry'
import { 
  BuildingStorefrontIcon, 
  PlusIcon
} from '@heroicons/react/20/solid'
import type { StatData, ActionData, ColumnDefinition } from '@/templates/types'

interface Shop {
  id: string
  slug: string
  name: string
  type: 'shop' | 'mini-shop'
  logo?: string
  products_count: number
  orders_count: number
  is_active: boolean
}

interface OrganizationDashboardProps {
  organization: {
    id: string
    slug: string
    name: string
  }
  shops: Shop[]
  stats: {
    active_shops?: number
    mini_shops?: number
    total_products?: number
    total_revenue?: number
    active_orders?: number
  }
}

export default function OrganizationDashboard({ organization, shops = [], stats = {} }: OrganizationDashboardProps) {
  // Prepare stats data for template
  const statsData: StatData[] = [
    {
      title: 'Active Shops',
      value: stats.active_shops || 0,
      change: `${stats.mini_shops || 0} mini shops`,
      trend: 'neutral'
    },
    {
      title: 'Total Products',
      value: stats.total_products || 0,
      change: 'Across all shops',
      trend: 'neutral'
    },
    {
      title: 'Total Revenue',
      value: `$${stats.total_revenue || 0}`,
      change: 'This month',
      trend: 'up'
    },
    {
      title: 'Active Orders',
      value: stats.active_orders || 0,
      change: 'Being processed',
      trend: 'neutral'
    }
  ]

  // Prepare actions for template
  const actions: ActionData[] = [
    {
      label: 'New Shop',
      href: `/org/${organization.id}/shops/create`,
      variant: 'primary',
      icon: <PlusIcon className="w-4 h-4" />
    }
  ]

  // Define table columns
  const columns: ColumnDefinition[] = [
    {
      key: 'name',
      label: 'Name',
      render: (value, row) => (
        <div data-cell="shop-name">
          {row.logo ? (
            <img data-element="shop-logo" src={row.logo} alt={row.name} />
          ) : (
            <div data-element="shop-icon">
              <BuildingStorefrontIcon />
            </div>
          )}
          {row.name}
        </div>
      )
    },
    {
      key: 'type',
      label: 'Type',
      render: (value) => (
        <Badge color={value === 'mini-shop' ? 'amber' : undefined}>
          {value === 'mini-shop' ? 'Mini Shop' : 'Full Shop'}
        </Badge>
      )
    },
    {
      key: 'products_count',
      label: 'Products',
      align: 'center'
    },
    {
      key: 'orders_count',
      label: 'Orders',
      align: 'center'
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (value) => (
        <Badge color={value ? 'lime' : 'pink'}>
          {value ? 'Active' : 'Inactive'}
        </Badge>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (_, row) => (
        <div data-cell="actions">
          <Button variant="ghost" href={`/org/${organization.id}/shop/${row.id}/settings`}>
            Settings
          </Button>
        </div>
      )
    }
  ]

  // Main content using table template
  const content = shops.length > 0 ? (
    <TableTemplate
      title="Your Shops"
      data={shops.map(shop => ({
        ...shop,
        _rowHref: `/org/${organization.id}/shop/${shop.id}`,
        _rowTitle: `Go to ${shop.name} shop workspace`
      }))}
      columns={columns}
      actions={actions}
    />
  ) : (
    <div data-component="empty-state">
      <BuildingStorefrontIcon data-element="empty-icon" />
      <h3 data-element="empty-title">No shops yet</h3>
      <p data-element="empty-description">Create your first shop to start selling.</p>
      <Button href={`/org/${organization.id}/shops/create`} variant="primary">
        <PlusIcon />
        Create Shop
      </Button>
    </div>
  )

  return (
    <OrganizationLayout organization={organization}>
      <Head title={`${organization.name} Dashboard`} />
      
      <DashboardTemplate
        title={`${organization.name} Dashboard`}
        description="Manage your shops and organization settings."
        stats={statsData}
        content={content}
        actions={actions}
      />
    </OrganizationLayout>
  )
}