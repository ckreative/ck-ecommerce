import { usePage } from '@inertiajs/react'
import { StackedLayout } from '@/catalyst/stacked-layout'
import { Avatar } from '@/catalyst/avatar'
import { Dropdown, DropdownButton, DropdownDivider, DropdownItem, DropdownLabel, DropdownMenu } from '@/catalyst/dropdown'
import { Navbar, NavbarDivider, NavbarItem, NavbarSection, NavbarSpacer } from '@/catalyst/navbar'
import { Sidebar, SidebarBody, SidebarFooter, SidebarHeader, SidebarHeading, SidebarItem, SidebarLabel, SidebarSection, SidebarSpacer } from '@/catalyst/sidebar'
import {
  ArrowRightStartOnRectangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Cog8ToothIcon,
  PlusIcon,
  UserCircleIcon,
} from '@heroicons/react/16/solid'
import {
  BuildingOfficeIcon,
  HomeIcon,
  UsersIcon,
  ChartBarIcon,
  CogIcon,
} from '@heroicons/react/20/solid'

export default function SuperAdminLayout({ children }) {
  const { auth, organizations = [] } = usePage().props
  const user = auth?.user

  return (
    <StackedLayout
      navbar={
        <Navbar>
          <NavbarSection className="max-lg:hidden">
            <NavbarItem href="/super-admin" current={window.location.pathname === '/super-admin'}>
              Dashboard
            </NavbarItem>
            <NavbarItem href="/super-admin/organizations" current={window.location.pathname.includes('/organizations')}>
              Organizations
            </NavbarItem>
            <NavbarItem href="/super-admin/users" current={window.location.pathname.includes('/users')}>
              Users
            </NavbarItem>
            <NavbarItem href="/super-admin/analytics" current={window.location.pathname.includes('/analytics')}>
              Analytics
            </NavbarItem>
            <NavbarItem href="/super-admin/settings" current={window.location.pathname.includes('/settings')}>
              Settings
            </NavbarItem>
          </NavbarSection>
          <NavbarSpacer />
          <NavbarSection>
            <Dropdown>
              <DropdownButton as={NavbarItem} className="focus:outline-none data-focus:outline-none">
                <Avatar 
                  src={user?.avatar} 
                  initials={user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'A'} 
                  className="bg-zinc-900 text-white dark:bg-white dark:text-black"
                  square 
                />
              </DropdownButton>
              <DropdownMenu className="min-w-64" anchor="bottom end">
                <DropdownItem href="/super-admin/profile">
                  <UserCircleIcon />
                  <DropdownLabel>My profile</DropdownLabel>
                </DropdownItem>
                <DropdownItem href="/super-admin/settings">
                  <Cog8ToothIcon />
                  <DropdownLabel>Settings</DropdownLabel>
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem href="/logout" method="post">
                  <ArrowRightStartOnRectangleIcon />
                  <DropdownLabel>Sign out</DropdownLabel>
                </DropdownItem>
              </DropdownMenu>
            </Dropdown>
          </NavbarSection>
        </Navbar>
      }
      sidebar={
        <Sidebar>
          <SidebarHeader>
            <SidebarItem href="/super-admin">
              <Avatar slot="icon" initials="SA" className="bg-zinc-900 text-white dark:bg-white dark:text-black" />
              <SidebarLabel className="text-lg font-bold">Super Admin</SidebarLabel>
            </SidebarItem>
          </SidebarHeader>
          
          <SidebarBody>
            <SidebarSection>
              <SidebarItem href="/super-admin" current={window.location.pathname === '/super-admin'}>
                <HomeIcon />
                <SidebarLabel>Dashboard</SidebarLabel>
              </SidebarItem>
              <SidebarItem href="/super-admin/organizations" current={window.location.pathname.includes('/organizations')}>
                <BuildingOfficeIcon />
                <SidebarLabel>Organizations</SidebarLabel>
              </SidebarItem>
              <SidebarItem href="/super-admin/users" current={window.location.pathname.includes('/users')}>
                <UsersIcon />
                <SidebarLabel>All Users</SidebarLabel>
              </SidebarItem>
              <SidebarItem href="/super-admin/analytics" current={window.location.pathname.includes('/analytics')}>
                <ChartBarIcon />
                <SidebarLabel>System Analytics</SidebarLabel>
              </SidebarItem>
              <SidebarItem href="/super-admin/settings" current={window.location.pathname.includes('/settings')}>
                <CogIcon />
                <SidebarLabel>System Settings</SidebarLabel>
              </SidebarItem>
            </SidebarSection>
            
            {organizations.length > 0 && (
              <>
                <SidebarSpacer />
                <SidebarSection>
                  <SidebarHeading>Organizations</SidebarHeading>
                  {organizations.slice(0, 5).map((org) => (
                    <SidebarItem key={org.id} href={`/org/${org.id}`}>
                      <BuildingOfficeIcon />
                      <SidebarLabel>{org.name}</SidebarLabel>
                    </SidebarItem>
                  ))}
                  <SidebarItem href="/super-admin/organizations">
                    <PlusIcon />
                    <SidebarLabel>View all</SidebarLabel>
                  </SidebarItem>
                </SidebarSection>
              </>
            )}
          </SidebarBody>
          
          <SidebarFooter className="max-lg:hidden">
            <Dropdown>
              <DropdownButton as={SidebarItem}>
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar src={user?.avatar || null} className="size-10" square />
                  <span className="min-w-0">
                    <span className="block truncate text-sm/5 font-medium text-zinc-950 dark:text-white">
                      {user?.name}
                    </span>
                    <span className="block truncate text-xs/5 font-normal text-zinc-500 dark:text-zinc-400">
                      Super Administrator
                    </span>
                  </span>
                </span>
                <ChevronUpIcon />
              </DropdownButton>
              <DropdownMenu className="min-w-64" anchor="top start">
                <DropdownItem href="/super-admin/profile">
                  <UserCircleIcon />
                  <DropdownLabel>My profile</DropdownLabel>
                </DropdownItem>
                <DropdownItem href="/super-admin/settings">
                  <Cog8ToothIcon />
                  <DropdownLabel>Settings</DropdownLabel>
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem href="/logout" method="post">
                  <ArrowRightStartOnRectangleIcon />
                  <DropdownLabel>Sign out</DropdownLabel>
                </DropdownItem>
              </DropdownMenu>
            </Dropdown>
          </SidebarFooter>
        </Sidebar>
      }
    >
      {children}
    </StackedLayout>
  )
}