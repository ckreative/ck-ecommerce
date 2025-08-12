import { usePage } from '@inertiajs/react'
import { StackedLayout } from '@/catalyst/stacked-layout'
import { Avatar } from '@/catalyst/avatar'
import { Dropdown, DropdownButton, DropdownDivider, DropdownItem, DropdownLabel, DropdownMenu } from '@/catalyst/dropdown'
import { Navbar, NavbarDivider, NavbarItem, NavbarSection, NavbarSpacer } from '@/catalyst/navbar'
import { Sidebar, SidebarBody, SidebarFooter, SidebarHeader, SidebarHeading, SidebarItem, SidebarLabel, SidebarSection, SidebarSpacer } from '@/catalyst/sidebar'
import {
  ArrowRightStartOnRectangleIcon,
  ChevronUpIcon,
  Cog8ToothIcon,
  PlusIcon,
  UserCircleIcon,
} from '@heroicons/react/16/solid'
import {
  BuildingStorefrontIcon,
  HomeIcon,
  CogIcon,
} from '@heroicons/react/20/solid'

export default function OrganizationLayout({ children, organization }) {
  const { auth, shops = [] } = usePage().props
  const user = auth?.user

  return (
    <StackedLayout
      navbar={
        <Navbar>
          <NavbarSection className="max-lg:hidden">
            <NavbarItem href={`/org/${organization.id}`} current={window.location.pathname === `/org/${organization.id}`}>
              Dashboard
            </NavbarItem>
            <NavbarItem href={`/org/${organization.id}/shops`} current={window.location.pathname.includes('/shops')}>
              Shops
            </NavbarItem>
            <NavbarItem href={`/org/${organization.id}/settings`} current={window.location.pathname.includes('/settings')}>
              Settings
            </NavbarItem>
          </NavbarSection>
          <NavbarSpacer />
          <NavbarSection>
            <Dropdown>
              <DropdownButton as={NavbarItem} className="focus:outline-none data-focus:outline-none">
                <Avatar 
                  src={user?.avatar} 
                  initials={user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'U'} 
                  className="bg-zinc-900 text-white dark:bg-white dark:text-black"
                  square 
                />
              </DropdownButton>
              <DropdownMenu className="min-w-64" anchor="bottom end">
                <DropdownItem href="/super-admin/profile">
                  <UserCircleIcon />
                  <DropdownLabel>My profile</DropdownLabel>
                </DropdownItem>
                <DropdownItem href={`/org/${organization.id}/settings`}>
                  <Cog8ToothIcon />
                  <DropdownLabel>Organization Settings</DropdownLabel>
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem href="/super-admin">
                  <HomeIcon />
                  <DropdownLabel>Back to Super Admin</DropdownLabel>
                </DropdownItem>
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
            <SidebarItem href={`/org/${organization.id}`}>
              <Avatar slot="icon" initials={organization.name ? organization.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'ORG'} className="bg-zinc-900 text-white dark:bg-white dark:text-black" />
              <SidebarLabel className="text-lg font-bold">{organization.name}</SidebarLabel>
            </SidebarItem>
          </SidebarHeader>
          
          <SidebarBody>
            <SidebarSection>
              <SidebarItem href={`/org/${organization.id}`} current={window.location.pathname === `/org/${organization.id}`}>
                <HomeIcon />
                <SidebarLabel>Dashboard</SidebarLabel>
              </SidebarItem>
              <SidebarItem href={`/org/${organization.id}/shops`} current={window.location.pathname.includes('/shops')}>
                <BuildingStorefrontIcon />
                <SidebarLabel>Shops</SidebarLabel>
              </SidebarItem>
              <SidebarItem href={`/org/${organization.id}/settings`} current={window.location.pathname.includes('/settings')}>
                <CogIcon />
                <SidebarLabel>Settings</SidebarLabel>
              </SidebarItem>
            </SidebarSection>
            
            {shops.length > 0 && (
              <>
                <SidebarSpacer />
                <SidebarSection>
                  <SidebarHeading>Your Shops</SidebarHeading>
                  {shops.slice(0, 5).map((shop) => (
                    <SidebarItem key={shop.id} href={`/org/${organization.id}/shop/${shop.id}`}>
                      <BuildingStorefrontIcon />
                      <SidebarLabel>{shop.name}</SidebarLabel>
                    </SidebarItem>
                  ))}
                  {shops.length > 5 && (
                    <SidebarItem href={`/org/${organization.id}/shops`}>
                      <PlusIcon />
                      <SidebarLabel>View all shops</SidebarLabel>
                    </SidebarItem>
                  )}
                </SidebarSection>
              </>
            )}
          </SidebarBody>
          
          <SidebarFooter className="max-lg:hidden">
            <Dropdown>
              <DropdownButton as={SidebarItem}>
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar src={user?.avatar} className="size-10" square initials={user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'U'} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm/5 font-medium text-zinc-950 dark:text-white">
                      {user?.name}
                    </span>
                    <span className="block truncate text-xs/5 font-normal text-zinc-500 dark:text-zinc-400">
                      {user?.role === 'super_admin' ? 'Super Admin' : 'Organization Admin'}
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
                <DropdownItem href={`/org/${organization.id}/settings`}>
                  <Cog8ToothIcon />
                  <DropdownLabel>Organization Settings</DropdownLabel>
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