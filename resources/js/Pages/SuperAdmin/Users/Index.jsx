import { Head } from '@inertiajs/react'
import SuperAdminLayout from '@/Layouts/SuperAdminLayout'
import { Badge } from '@/catalyst/badge'
import { Button } from '@/catalyst/button'
import { Heading } from '@/catalyst/heading'
import { Text } from '@/catalyst/text'
import { TableTemplate } from '@/templates'
import { Avatar } from '@/catalyst/avatar'
import { 
  UserIcon,
  PlusIcon 
} from '@heroicons/react/20/solid'

export default function UsersIndex({ users }) {
  // Define columns for users table
  const usersColumns = [
    {
      key: 'name',
      label: 'User',
      render: (value, row) => (
        <div className="flex items-center gap-3 font-medium">
          <Avatar 
            src={row.avatar} 
            initials={row.name ? row.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'U'}
            className="size-8"
          />
          {value}
        </div>
      )
    },
    {
      key: 'email',
      label: 'Email',
      render: (value) => (
        <span className="text-zinc-500 dark:text-zinc-400">
          {value}
        </span>
      )
    },
    {
      key: 'organization',
      label: 'Organization',
      render: () => (
        <span className="text-zinc-500 dark:text-zinc-400">N/A</span>
      )
    },
    {
      key: 'role',
      label: 'Role',
      render: (value) => (
        <Badge color={
          value === 'super_admin' ? 'purple' :
          value === 'admin' ? 'blue' :
          value === 'shop_admin' ? 'lime' :
          'zinc'
        }>
          {value?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
        </Badge>
      )
    },
    {
      key: 'email_verified_at',
      label: 'Status',
      render: (value) => (
        <Badge color={value ? 'lime' : 'pink'}>
          {value ? 'Verified' : 'Unverified'}
        </Badge>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (_, row) => (
        <div className="flex gap-2 justify-end">
          <Button plain href={`/super-admin/users/${row.id}/edit`}>
            Edit
          </Button>
          <Button plain href={`/super-admin/users/${row.id}`}>
            View
          </Button>
        </div>
      )
    }
  ];

  return (
    <SuperAdminLayout>
      <Head title="Users" />
      
      <div className="flex items-end justify-between">
        <div>
          <Heading>All Users</Heading>
          <Text className="mt-2">Manage all users across the system.</Text>
        </div>
        <Button href="/super-admin/users/create">
          <PlusIcon />
          New User
        </Button>
      </div>

      {users.data && users.data.length > 0 ? (
        <div className="mt-8">
          <TableTemplate
            title=""
            data={users.data.map(user => ({
              ...user,
              _rowHref: `/super-admin/users/${user.id}`,
              _rowTitle: `View ${user.name}`
            }))}
            columns={usersColumns}
          />
        </div>
      ) : (
        <div className="mt-16 text-center">
          <UserIcon className="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-600" />
          <Heading level={3} className="mt-4">No users yet</Heading>
          <Text className="mt-2">Get started by creating your first user.</Text>
          <div className="mt-6">
            <Button href="/super-admin/users/create">
              <PlusIcon />
              Create User
            </Button>
          </div>
        </div>
      )}

      {/* Pagination would go here if needed */}
    </SuperAdminLayout>
  )
}