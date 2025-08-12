import { Head } from '@inertiajs/react'
import SuperAdminLayout from '@/Layouts/SuperAdminLayout'
import { Badge } from '@/catalyst/badge'
import { Button } from '@/catalyst/button'
import { Heading } from '@/catalyst/heading'
import { Text } from '@/catalyst/text'
import { TableTemplate } from '@/templates'
import { 
  BuildingOfficeIcon,
  PlusIcon 
} from '@heroicons/react/20/solid'

export default function OrganizationsIndex({ organizations }) {
  // Define columns for organizations table
  const organizationsColumns = [
    {
      key: 'name',
      label: 'Name',
      render: (value, row) => (
        <div className="flex items-center gap-3 font-medium">
          {row.logo ? (
            <img className="h-8 w-8 rounded" src={row.logo} alt={row.name} />
          ) : (
            <div className="h-8 w-8 rounded bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <BuildingOfficeIcon className="h-5 w-5 text-zinc-400 dark:text-zinc-600" />
            </div>
          )}
          {value}
        </div>
      )
    },
    {
      key: 'domain',
      label: 'Domain',
      render: (value) => (
        <span className="text-zinc-500 dark:text-zinc-400">
          {value || 'No domain set'}
        </span>
      )
    },
    {
      key: 'shops_count',
      label: 'Shops',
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
          <Button plain href={`/super-admin/organizations/${row.id}/edit`}>
            Edit
          </Button>
          <Button plain href={`/org/${row.id}`}>
            View
          </Button>
        </div>
      )
    }
  ];

  return (
    <SuperAdminLayout>
      <Head title="Organizations" />
      
      <div className="flex items-end justify-between">
        <div>
          <Heading>Organizations</Heading>
          <Text className="mt-2">Manage all organizations in the system.</Text>
        </div>
        <Button href="/super-admin/organizations/create">
          <PlusIcon />
          New Organization
        </Button>
      </div>

      {organizations.data && organizations.data.length > 0 ? (
        <div className="mt-8">
          <TableTemplate
            title=""
            data={organizations.data.map(org => ({
              ...org,
              _rowHref: `/org/${org.id}`,
              _rowTitle: `View ${org.name}`
            }))}
            columns={organizationsColumns}
          />
        </div>
      ) : (
        <div className="mt-16 text-center">
          <BuildingOfficeIcon className="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-600" />
          <Heading level={3} className="mt-4">No organizations yet</Heading>
          <Text className="mt-2">Get started by creating your first organization.</Text>
          <div className="mt-6">
            <Button href="/super-admin/organizations/create">
              <PlusIcon />
              Create Organization
            </Button>
          </div>
        </div>
      )}

      {/* Pagination would go here if needed */}
    </SuperAdminLayout>
  )
}