import { useState } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { SidebarLayout } from '@/Components/sidebar-layout'
import { Avatar } from '@/Components/avatar'
import { Badge } from '@/Components/badge'
import { Dropdown, DropdownButton, DropdownDivider, DropdownItem, DropdownLabel, DropdownMenu } from '@/Components/dropdown'
import { Navbar, NavbarItem, NavbarSection, NavbarSpacer } from '@/Components/navbar'
import { Sidebar, SidebarBody, SidebarFooter, SidebarHeader, SidebarHeading, SidebarItem, SidebarLabel, SidebarSection, SidebarSpacer } from '@/Components/sidebar'
import {
  ArrowRightStartOnRectangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  Cog8ToothIcon,
  PlusIcon,
  UserCircleIcon,
  ArrowLeftIcon,
  LightBulbIcon,
  ShieldCheckIcon,
  BuildingStorefrontIcon,
} from '@heroicons/react/16/solid'
import {
  HomeIcon,
  ShoppingBagIcon,
  TagIcon,
  ShoppingCartIcon,
  UsersIcon,
  ChartBarIcon,
  CogIcon,
  CreditCardIcon,
  TruckIcon,
  ChatBubbleBottomCenterTextIcon,
  BellIcon,
  DocumentTextIcon,
} from '@heroicons/react/20/solid'

export default function ShopLayout({ children, organization, shop }) {
  const { auth } = usePage().props
  const user = auth.user
  const [expandedSections, setExpandedSections] = useState(['commerce'])

  const toggleSection = (section) => {
    setExpandedSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    )
  }

  return (
    <SidebarLayout
      navbar={
        <Navbar>
          <NavbarSection>
            <NavbarItem href={`/org/${organization.slug}`} aria-label="Back to Organization">
              <ArrowLeftIcon />
            </NavbarItem>
            <nav className="flex items-center gap-2 px-3" aria-label="Breadcrumb">
              <Link 
                href={`/org/${organization.slug}`} 
                className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors hidden sm:inline"
                title={`Back to ${organization.name} dashboard`}
              >
                {organization.name}
              </Link>
              <span className="text-sm text-zinc-400 hidden sm:inline">/</span>
              <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{shop.name}</span>
              <div className="flex items-center gap-2 ml-2">
                {shop.type === 'mini-shop' && (
                  <Badge color="amber">Mini Shop</Badge>
                )}
                {shop.status && (
                  <div 
                    className={`h-2 w-2 rounded-full ${
                      shop.status === 'active' 
                        ? 'bg-green-400' 
                        : shop.status === 'inactive'
                        ? 'bg-red-400'
                        : 'bg-yellow-400'
                    }`}
                    title={`Shop status: ${shop.status}`}
                  />
                )}
              </div>
            </nav>
          </NavbarSection>
          <NavbarSpacer />
          <NavbarSection>
            <NavbarItem href={`/org/${organization.slug}/shop/${shop.slug}/notifications`}>
              <BellIcon />
            </NavbarItem>
            <Dropdown>
              <DropdownButton as={NavbarItem}>
                <Avatar src={user?.avatar} square />
              </DropdownButton>
              <DropdownMenu className="min-w-64" anchor="bottom end">
                <DropdownItem href="/super-admin/profile">
                  <UserCircleIcon />
                  <DropdownLabel>My profile</DropdownLabel>
                </DropdownItem>
                <DropdownItem href={`/org/${organization.slug}/shop/${shop.slug}/settings`}>
                  <Cog8ToothIcon />
                  <DropdownLabel>Shop Settings</DropdownLabel>
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem href={`/org/${organization.slug}`}>
                  <ArrowLeftIcon />
                  <DropdownLabel>Back to {organization.name}</DropdownLabel>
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
            <Dropdown>
              <DropdownButton as={SidebarItem}>
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-950/5 dark:bg-white/5">
                    <BuildingStorefrontIcon className="h-6 w-6 text-zinc-500 dark:text-zinc-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm/5 font-medium text-zinc-950 dark:text-white">
                      {shop.name}
                    </p>
                    <div className="flex items-center gap-2">
                      <p className="truncate text-xs/5 text-zinc-500 dark:text-zinc-400">
                        {shop.type === 'mini-shop' ? 'Mini Shop' : 'Shop'}
                      </p>
                      {shop.status && (
                        <div className={`h-2 w-2 rounded-full ${
                          shop.status === 'active' 
                            ? 'bg-green-400' 
                            : shop.status === 'inactive'
                            ? 'bg-red-400'
                            : 'bg-yellow-400'
                        }`} />
                      )}
                    </div>
                  </div>
                </div>
                <ChevronDownIcon />
              </DropdownButton>
              <DropdownMenu className="min-w-64" anchor="bottom start">
                <DropdownItem href={`/org/${organization.slug}/shops`}>
                  <BuildingStorefrontIcon />
                  <DropdownLabel>Switch Shop</DropdownLabel>
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem href={`/org/${organization.slug}`}>
                  <ArrowLeftIcon />
                  <DropdownLabel>Back to Organization</DropdownLabel>
                </DropdownItem>
              </DropdownMenu>
            </Dropdown>
          </SidebarHeader>
          
          <SidebarBody>
            <SidebarSection>
              <SidebarItem 
                href={`/org/${organization.slug}/shop/${shop.slug}`}
                current={window.location.pathname === `/org/${organization.slug}/shop/${shop.slug}`}
              >
                <HomeIcon />
                <SidebarLabel>Dashboard</SidebarLabel>
              </SidebarItem>
            </SidebarSection>

            <SidebarSection>
              <SidebarHeading>
                <button 
                  onClick={() => toggleSection('commerce')}
                  className="flex w-full items-center justify-between hover:text-zinc-950 dark:hover:text-white transition-colors"
                >
                  <span>Commerce</span>
                  {expandedSections.includes('commerce') ? 
                    <ChevronUpIcon className="h-4 w-4 text-zinc-400 dark:text-zinc-500" /> : 
                    <ChevronDownIcon className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                  }
                </button>
              </SidebarHeading>
              {expandedSections.includes('commerce') && (
                <>
                  <SidebarItem 
                    href={`/org/${organization.slug}/shop/${shop.slug}/products`}
                    current={window.location.pathname.includes('/products')}
                  >
                    <ShoppingBagIcon />
                    <SidebarLabel>Products</SidebarLabel>
                  </SidebarItem>
                  <SidebarItem 
                    href={`/org/${organization.slug}/shop/${shop.slug}/categories`}
                    current={window.location.pathname.includes('/categories')}
                  >
                    <TagIcon />
                    <SidebarLabel>Categories</SidebarLabel>
                  </SidebarItem>
                  <SidebarItem 
                    href={`/org/${organization.slug}/shop/${shop.slug}/orders`}
                    current={window.location.pathname.includes('/orders')}
                  >
                    <ShoppingCartIcon />
                    <SidebarLabel>Orders</SidebarLabel>
                  </SidebarItem>
                  <SidebarItem 
                    href={`/org/${organization.slug}/shop/${shop.slug}/customers`}
                    current={window.location.pathname.includes('/customers')}
                  >
                    <UsersIcon />
                    <SidebarLabel>Customers</SidebarLabel>
                  </SidebarItem>
                </>
              )}
            </SidebarSection>

            <SidebarSection>
              <SidebarHeading>Operations</SidebarHeading>
              <SidebarItem 
                href={`/org/${organization.slug}/shop/${shop.slug}/shipping`}
                current={window.location.pathname.includes('/shipping')}
              >
                <TruckIcon />
                <SidebarLabel>Shipping</SidebarLabel>
              </SidebarItem>
              <SidebarItem 
                href={`/org/${organization.slug}/shop/${shop.slug}/payments`}
                current={window.location.pathname.includes('/payments')}
              >
                <CreditCardIcon />
                <SidebarLabel>Payments</SidebarLabel>
              </SidebarItem>
              <SidebarItem 
                href={`/org/${organization.slug}/shop/${shop.slug}/reviews`}
                current={window.location.pathname.includes('/reviews')}
              >
                <ChatBubbleBottomCenterTextIcon />
                <SidebarLabel>Reviews</SidebarLabel>
              </SidebarItem>
            </SidebarSection>

            <SidebarSection>
              <SidebarHeading>Analytics</SidebarHeading>
              <SidebarItem 
                href={`/org/${organization.slug}/shop/${shop.slug}/analytics`}
                current={window.location.pathname.includes('/analytics')}
              >
                <ChartBarIcon />
                <SidebarLabel>Analytics</SidebarLabel>
              </SidebarItem>
              <SidebarItem 
                href={`/org/${organization.slug}/shop/${shop.slug}/reports`}
                current={window.location.pathname.includes('/reports')}
              >
                <DocumentTextIcon />
                <SidebarLabel>Reports</SidebarLabel>
              </SidebarItem>
            </SidebarSection>

            <SidebarSpacer />

            <SidebarSection>
              <SidebarItem 
                href={`/org/${organization.slug}/shop/${shop.slug}/settings`}
                current={window.location.pathname.includes('/settings')}
              >
                <CogIcon />
                <SidebarLabel>Settings</SidebarLabel>
              </SidebarItem>
            </SidebarSection>
          </SidebarBody>

          <SidebarFooter>
            <Dropdown>
              <DropdownButton as={SidebarItem}>
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar src={user?.avatar} className="size-10" square />
                  <span className="min-w-0">
                    <span className="block truncate text-sm/5 font-medium text-zinc-950 dark:text-white">
                      {user?.name}
                    </span>
                    <span className="block truncate text-xs/5 font-normal text-zinc-500 dark:text-zinc-400">
                      {user?.shop_role || 'Shop Manager'}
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
                <DropdownItem href={`/org/${organization.slug}/shop/${shop.slug}/settings`}>
                  <Cog8ToothIcon />
                  <DropdownLabel>Shop Settings</DropdownLabel>
                </DropdownItem>
                <DropdownDivider />
                <DropdownItem href={`/org/${organization.slug}`}>
                  <ArrowLeftIcon />
                  <DropdownLabel>Back to Organization</DropdownLabel>
                </DropdownItem>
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
    </SidebarLayout>
  )
}

