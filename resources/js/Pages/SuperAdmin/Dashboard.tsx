import { Head } from '@inertiajs/react'
import SuperAdminLayout from '@/Layouts/SuperAdminLayout'
import { DashboardTemplate, TableTemplate } from '@/templates'
import { Badge, Button } from '@/components/registry'
import { 
  BuildingOfficeIcon, 
  PlusIcon 
} from '@heroicons/react/20/solid'
import type { StatData, ActionData, ColumnDefinition } from '@/templates/types'

interface Organization {
  id: string
  slug: string
  name: string
  domain?: string
  shops_count: number
  is_active: boolean
}

interface SuperAdminDashboardProps {
  organizations: Organization[]
  stats: {
    total_organizations?: number
    total_shops?: number
    total_users?: number
  }
}

export default function SuperAdminDashboard({ organizations = [], stats = {} }: SuperAdminDashboardProps) {
  // Prepare stats data for template
  const statsData: StatData[] = [
    {
      title: 'Total Organizations',
      value: stats.total_organizations || 0,
      change: '+12%',
      trend: 'up'
    },
    {
      title: 'Total Shops',
      value: stats.total_shops || 0,
      change: '+8%',
      trend: 'up'
    },
    {
      title: 'Total Users',
      value: stats.total_users || 0,
      change: '+23%',
      trend: 'up'
    },
    {
      title: 'System Health',
      value: '98.5%',
      change: '+0.5%',
      trend: 'up'
    }
  ]

  // Prepare actions for template
  const actions: ActionData[] = [
    {
      label: 'New Organization',
      href: '/super-admin/organizations/create',
      variant: 'primary',
      icon: <PlusIcon className="w-4 h-4" />
    }
  ]

  // Define table columns
  const columns: ColumnDefinition[] = [
    {
      key: 'name',
      label: 'Name'
    },
    {
      key: 'domain',
      label: 'Domain',
      render: (value) => value || 'No domain set'
    },
    {
      key: 'shops_count',
      label: 'Shops',
      render: (value) => (
        <Badge>{value || 0} shops</Badge>
      )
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
        <Button variant="ghost" href={`/org/${row.id}`}>
          View
        </Button>
      )
    }
  ]

  // Main content using table template
  const content = organizations.length > 0 ? (
    <TableTemplate
      title="Organizations"
      data={organizations}
      columns={columns}
      actions={actions}
    />
  ) : (
    <div data-component="empty-state">
      <BuildingOfficeIcon data-element="empty-icon" />
      <h3 data-element="empty-title">No organizations yet</h3>
      <p data-element="empty-description">Get started by creating your first organization.</p>
      <Button href="/super-admin/organizations/create" variant="primary">
        <PlusIcon />
        Create Organization
      </Button>
    </div>
  )

  return (
    <SuperAdminLayout>
      <Head title="Super Admin Dashboard" />
      
      <DashboardTemplate
        title="Super Admin Dashboard"
        description="Manage all organizations and system settings."
        stats={statsData}
        content={content}
      />
    </SuperAdminLayout>
  )
}