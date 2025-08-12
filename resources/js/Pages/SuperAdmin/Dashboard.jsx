import { Head } from '@inertiajs/react'
import SuperAdminLayout from '@/Layouts/SuperAdminLayout'
import { Badge } from '@/catalyst/badge'
import { Button } from '@/catalyst/button'
import { Divider } from '@/catalyst/divider'
import { Heading, Subheading } from '@/catalyst/heading'
import { Text } from '@/catalyst/text'
import { TableTemplate } from '@/templates'
import { 
  BuildingOfficeIcon, 
  UsersIcon, 
  ShoppingBagIcon,
  ChartBarIcon,
  PlusIcon 
} from '@heroicons/react/20/solid'

export default function SuperAdminDashboard({ organizations = [], stats = {} }) {
  // Define columns for organizations table
  const organizationsColumns = [
    {
      key: 'name',
      label: 'Name',
      render: (value) => <span className="font-medium">{value}</span>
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
      render: (value) => <Badge>{value || 0} shops</Badge>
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
        <Button plain href={`/org/${row.id}`}>
          View
        </Button>
      )
    }
  ];

  return (
    <SuperAdminLayout>
      <Head title="Super Admin Dashboard" />
      
      <Heading>Super Admin Dashboard</Heading>
      <Text className="mt-2">Manage all organizations and system settings.</Text>

      <div className="mt-8 flex items-end justify-between">
        <Subheading>Overview</Subheading>
      </div>
      
      <div className="mt-4 grid gap-8 sm:grid-cols-2 xl:grid-cols-4">
        <Stat 
          title="Total Organizations" 
          value={stats.total_organizations || 0}
          change="+12%"
        />
        <Stat 
          title="Total Shops" 
          value={stats.total_shops || 0}
          change="+8%"
        />
        <Stat 
          title="Total Users" 
          value={stats.total_users || 0}
          change="+23%"
        />
        <Stat 
          title="System Health" 
          value="98.5%"
          change="+0.5%"
        />
      </div>

      {organizations.length > 0 ? (
        <div className="mt-14">
          <TableTemplate
            title="Organizations"
            data={organizations.map(org => ({
              ...org,
              _rowHref: `/org/${org.id}`,
              _rowTitle: `View ${org.name}`
            }))}
            columns={organizationsColumns}
            actions={[
              {
                label: 'New Organization',
                href: '/super-admin/organizations/create',
                variant: 'primary',
                icon: <PlusIcon />
              }
            ]}
          />
        </div>
      ) : (
        <div className="mt-14">
          <div className="flex items-end justify-between">
            <Subheading>Organizations</Subheading>
            <Button href="/super-admin/organizations/create">
              <PlusIcon />
              New Organization
            </Button>
          </div>
          <div className="mt-8 text-center">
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
        </div>
      )}
    </SuperAdminLayout>
  )
}

function Stat({ title, value, change }) {
  return (
    <div>
      <Divider />
      <div className="mt-6 text-lg/6 font-medium sm:text-sm/6">{title}</div>
      <div className="mt-3 text-3xl/8 font-semibold sm:text-2xl/8">{value}</div>
      <div className="mt-3 text-sm/6 sm:text-xs/6">
        <Badge color={change.startsWith('+') ? 'lime' : 'pink'}>{change}</Badge>{' '}
        <span className="text-zinc-500 dark:text-zinc-400">from last week</span>
      </div>
    </div>
  )
}