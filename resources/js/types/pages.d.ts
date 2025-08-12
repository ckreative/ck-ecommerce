/**
 * Page Props Type Definitions
 * Define props for each Inertia page component
 */

import { 
  Organization, 
  Shop, 
  User, 
  AuthUser,
  PaginatedResponse, 
  Stats, 
  Filters,
  ValidationErrors 
} from './models';

// Auth Pages
export interface LoginPageProps {
  canResetPassword: boolean;
  status?: string;
  errors?: ValidationErrors;
}

// Super Admin Pages
export interface SuperAdminDashboardProps {
  stats: {
    totalOrganizations: number;
    activeOrganizations: number;
    totalUsers: number;
    totalShops: number;
  };
  recentOrganizations: Organization[];
  recentUsers: User[];
}

export interface SuperAdminOrganizationsIndexProps {
  organizations: PaginatedResponse<Organization>;
  filters: Filters;
}

export interface SuperAdminOrganizationsCreateProps {
  errors?: ValidationErrors;
}

export interface SuperAdminUsersIndexProps {
  users: PaginatedResponse<User>;
  filters: Filters;
}

export interface SuperAdminAnalyticsProps {
  stats: Stats;
  charts: {
    organizationGrowth: any[];
    userActivity: any[];
    shopCreation: any[];
  };
}

export interface SuperAdminSettingsProps {
  settings: Record<string, any>;
}

// Organization Pages
export interface OrganizationDashboardProps {
  organization: Organization;
  shops: Shop[];
  stats: {
    activeShops: number;
    miniShops: number;
    totalProducts: number;
    totalRevenue: number | string;
    activeOrders: number;
  };
}

export interface OrganizationShopsIndexProps {
  organization: Organization;
  shops: PaginatedResponse<Shop>;
  filters: Filters;
}

export interface OrganizationShopsCreateProps {
  organization: Organization;
  errors?: ValidationErrors;
}

export interface OrganizationUsersIndexProps {
  organization: Organization;
  users: PaginatedResponse<User>;
  filters: Filters;
}

export interface OrganizationSettingsProps {
  organization: Organization;
  settings: Record<string, any>;
}

// Shop Pages
export interface ShopDashboardProps {
  shop: Shop;
  stats: {
    totalProducts: number;
    totalOrders: number;
    totalCustomers: number;
    revenue: number | string;
    pendingOrders: number;
    lowStockProducts: number;
  };
  recentOrders: any[];
  topProducts: any[];
}

export interface ShopProductsIndexProps {
  shop: Shop;
  products: PaginatedResponse<any>;
  filters: Filters;
}

export interface ShopProductsCreateProps {
  shop: Shop;
  categories: any[];
  errors?: ValidationErrors;
}

export interface ShopOrdersIndexProps {
  shop: Shop;
  orders: PaginatedResponse<any>;
  filters: Filters;
}

export interface ShopCustomersIndexProps {
  shop: Shop;
  customers: PaginatedResponse<any>;
  filters: Filters;
}

export interface ShopAnalyticsProps {
  shop: Shop;
  stats: Stats;
  charts: {
    salesTrend: any[];
    topProducts: any[];
    customerGrowth: any[];
  };
}

export interface ShopSettingsProps {
  shop: Shop;
  settings: Record<string, any>;
}

// Profile Pages
export interface ProfileEditProps {
  user: User;
  mustVerifyEmail: boolean;
  status?: string;
}

// Shared Props (available on all pages)
export interface SharedProps {
  auth: {
    user: AuthUser | null;
  };
  flash: {
    success?: string;
    error?: string;
    warning?: string;
    info?: string;
  };
  errors?: ValidationErrors;
}