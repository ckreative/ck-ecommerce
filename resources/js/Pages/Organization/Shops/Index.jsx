import { Head } from '@inertiajs/react'
import OrganizationLayout from '@/Layouts/OrganizationLayout'
import { Badge } from '@/catalyst/badge'
import { Button } from '@/catalyst/button'
import { Heading } from '@/catalyst/heading'
import { Text } from '@/catalyst/text'
import { TableTemplate } from '@/templates'
import { 
  BuildingStorefrontIcon,
  PlusIcon 
} from '@heroicons/react/20/solid'

export default function ShopsIndex({ organization, shops }) {
  // Define columns for shops table
  const shopsColumns = [
    {
      key: 'name',
      label: 'Name',
      render: (value, row) => (
        <div className="flex items-center gap-3 font-medium">
          {row.logo ? (
            <img className="h-8 w-8 rounded" src={row.logo} alt={row.name} />
          ) : (
            <div className="h-8 w-8 rounded bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <BuildingStorefrontIcon className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
            </div>
          )}
          {value}
        </div>
      )
    },
    {
      key: 'type',
      label: 'Type',
      render: (value) => (
        value === 'mini-shop' ? (
          <Badge color="amber">Mini Shop</Badge>
        ) : (
          <Badge>Full Shop</Badge>
        )
      )
    },
    {
      key: 'domain',
      label: 'Domain',
      render: (value) => (
        <Text>
          {value || 'No domain'}
        </Text>
      )
    },
    {
      key: 'products_count',
      label: 'Products',
      render: (value) => <Badge>{value || 0}</Badge>
    },
    {
      key: 'users_count',
      label: 'Users',
      render: (value) => <Badge>{value || 0}</Badge>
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
      <Head title="Shops" />
      
      <div className="flex items-end justify-between">
        <div>
          <Heading>Shops</Heading>
          <Text className="mt-2">Manage all shops for {organization.name}.</Text>
        </div>
        <Button href={`/org/${organization.id}/shops/create`}>
          <PlusIcon />
          New Shop
        </Button>
      </div>

      {shops.data && shops.data.length > 0 ? (
        <div className="mt-8">
          <TableTemplate
            title=""
            data={shops.data.map(shop => ({
              ...shop,
              _rowHref: `/org/${organization.id}/shop/${shop.id}`,
              _rowTitle: `View ${shop.name}`
            }))}
            columns={shopsColumns}
          />
        </div>
      ) : (
        <div className="mt-16 text-center">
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

      {/* Pagination would go here if needed */}
    </OrganizationLayout>
  )
}