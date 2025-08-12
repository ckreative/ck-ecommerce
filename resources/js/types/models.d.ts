/**
 * Model Type Definitions
 * Auto-generated from Laravel DTOs
 */

// Global declarations
declare global {
  function route(name: string, params?: any, absolute?: boolean): string;
  interface Window {
    route: (name: string, params?: any, absolute?: boolean) => string;
  }
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  logo: string | null;
  description: string | null;
  settings: Record<string, any>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  shops?: Shop[] | null;
  users?: User[] | null;
  shopsCount?: number | null;
  usersCount?: number | null;
}

export interface Shop {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  domain: string | null;
  logo: string | null;
  description: string | null;
  type: 'standard' | 'mini-shop' | 'enterprise';
  settings: Record<string, any>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  organization?: Organization | null;
  users?: User[] | null;
  usersCount?: number | null;
  productsCount?: number | null;
  ordersCount?: number | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  emailVerifiedAt: string | null;
  avatar: string | null;
  role: string | null;
  isSuperAdmin: boolean;
  createdAt: string;
  updatedAt: string;
  organizations?: Organization[] | null;
  shops?: Shop[] | null;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  isSuperAdmin: boolean;
  emailVerified: boolean;
  permissions: string[];
}

export interface PaginationMeta {
  currentPage: number;
  lastPage: number;
  perPage: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
  path?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
  links: PaginationLinks;
}

export interface Stats {
  [key: string]: number | string;
}

export interface Filters {
  search?: string;
  sort?: string;
  direction?: 'asc' | 'desc';
  status?: string;
  category?: string;
  [key: string]: any;
}

export interface FlashMessage {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

export interface ValidationErrors {
  [field: string]: string[];
}