import { Head } from '@inertiajs/react'
import OrganizationLayout from '@/Layouts/OrganizationLayout'
import { Badge } from '@/catalyst/badge'
import { Button } from '@/catalyst/button'
import { Divider } from '@/catalyst/divider'
import { Heading, Subheading } from '@/catalyst/heading'
import { Text } from '@/catalyst/text'
import { TableTemplate } from '@/templates'
import { 
  BuildingStorefrontIcon, 
  UsersIcon, 
  ShoppingBagIcon,
  CurrencyDollarIcon,
  TruckIcon,
  PlusIcon
} from '@heroicons/react/20/solid'

export default function OrganizationDashboard({ organization, shops = [], stats = {} }) {
  // Define columns for shops table
  const shopsColumns = [
    {
      key: 'name',
      label: 'Name',
      render: (value, row) => (
        <div className="flex items-center gap-3">
          {row.logo ? (
            <img className="h-8 w-8 rounded" src={row.logo} alt={row.name} />
          ) : (
            <div className="h-8 w-8 rounded bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <BuildingStorefrontIcon className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
            </div>
          )}
          {row.name}
        </div>
      )
    },
    {
      key: 'type',
      label: 'Type',
      render: (value, row) => (
        row.type === 'mini-shop' ? (
          <Badge color="amber">Mini Shop</Badge>
        ) : (
          <Badge>Full Shop</Badge>
        )
      )
    },
    {
      key: 'products_count',
      label: 'Products',
      render: (value) => value || 0
    },
    {
      key: 'orders_count',
      label: 'Orders',
      render: (value) => value || 0
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (value, row) => (
        <Badge color={row.is_active ? 'lime' : 'pink'}>
          {row.is_active ? 'Active' : 'Inactive'}
        </Badge>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (_, row) => (
        <div className="flex gap-2 justify-end">
          <Button plain href={`/org/${organization.id}/shop/${row.id}/settings`}>
            Settings
          </Button>
          <Button plain href={`/org/${organization.id}/shop/${row.id}`}>
            Manage
          </Button>
        </div>
      )
    }
  ];

  return (
    <OrganizationLayout organization={organization}>
      <Head title={`${organization.name} Dashboard`} />
      
      <Heading>{organization.name} Dashboard</Heading>
      <Text className="mt-2">Manage your shops and organization settings.</Text>

      <div className="mt-8 flex items-end justify-between">
        <Subheading>Overview</Subheading>
      </div>
      
      <div className="mt-4 grid gap-8 sm:grid-cols-2 xl:grid-cols-4">
        <Stat 
          title="Active Shops" 
          value={stats.active_shops || 0}
          change={`${stats.mini_shops || 0} mini shops`}
        />
        <Stat 
          title="Total Products" 
          value={stats.total_products || 0}
          change="Across all shops"
        />
        <Stat 
          title="Total Revenue" 
          value={`$${stats.total_revenue || 0}`}
          change="This month"
        />
        <Stat 
          title="Active Orders" 
          value={stats.active_orders || 0}
          change="Being processed"
        />
      </div>

      <div className="mt-14 flex items-end justify-between">
        <Subheading>Your Shops</Subheading>
        <Button href={`/org/${organization.id}/shops/create`}>
          <PlusIcon />
          New Shop
        </Button>
      </div>

      {shops.length > 0 ? (
        <div className="mt-4">
          <TableTemplate
            title=""
            data={shops.map(shop => ({
              ...shop,
              _rowHref: `/org/${organization.id}/shop/${shop.id}`,
              _rowTitle: `Manage ${shop.name}`
            }))}
            columns={shopsColumns}
          />
        </div>
      ) : (
        <div className="mt-8 text-center">
          <BuildingStorefrontIcon className="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-600" />
          <Heading level={3} className="mt-4">No shops yet</Heading>
          <Text className="mt-2">Create your first shop to start selling.</Text>
          <div className="mt-6">
            <Button href={`/org/${organization.id}/shops/create`}>
              <PlusIcon />
              Create Shop
            </Button>
          </div>
        </div>
      )}
    </OrganizationLayout>
  )
}

function Stat({ title, value, change }) {
  return (
    <div>
      <Divider />
      <div className="mt-6">
        <Text>{title}</Text>
      </div>
      <div className="mt-3">
        <Heading level={2}>{value}</Heading>
      </div>
      <div className="mt-3">
        <Text>{change}</Text>
      </div>
    </div>
  )
}