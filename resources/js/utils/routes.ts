/**
 * Centralized URL helper for consistent route generation
 * Replaces inconsistent usage of route() helper and template literals
 */

interface RouteParams {
  organizationId?: string;
  shopId?: string;
  productId?: string;
  categoryId?: string;
  orderId?: string;
  customerId?: string;
  [key: string]: string | undefined;
}

class RouteHelper {
  private baseUrl: string = '';

  /**
   * Organization routes
   */
  organization = {
    dashboard: (orgId: string) => `/org/${orgId}/dashboard`,
    settings: (orgId: string) => `/org/${orgId}/settings`,
    shops: (orgId: string) => `/org/${orgId}/shops`,
    createShop: (orgId: string) => `/org/${orgId}/shops/create`,
    analytics: (orgId: string) => `/org/${orgId}/analytics`,
  };

  /**
   * Shop routes
   */
  shop = {
    dashboard: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/dashboard`,
    settings: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/settings`,
    
    // Product routes
    products: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/products`,
    createProduct: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/products/create`,
    editProduct: (orgId: string, shopId: string, productId: string) => `/org/${orgId}/shop/${shopId}/products/${productId}/edit`,
    viewProduct: (orgId: string, shopId: string, productId: string) => `/org/${orgId}/shop/${shopId}/products/${productId}`,
    archiveProduct: (orgId: string, shopId: string, productId: string) => `/org/${orgId}/shop/${shopId}/products/${productId}/archive`,
    restoreProduct: (orgId: string, shopId: string, productId: string) => `/org/${orgId}/shop/${shopId}/products/${productId}/restore`,
    
    // Category routes
    categories: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/categories`,
    importCategories: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/categories/import`,
    createCategory: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/categories/create`,
    editCategory: (orgId: string, shopId: string, categoryId: string) => `/org/${orgId}/shop/${shopId}/categories/${categoryId}/edit`,
    
    // Order routes
    orders: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/orders`,
    pendingOrders: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/orders?status=pending`,
    viewOrder: (orgId: string, shopId: string, orderId: string) => `/org/${orgId}/shop/${shopId}/orders/${orderId}`,
    
    // Customer routes
    customers: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/customers`,
    viewCustomer: (orgId: string, shopId: string, customerId: string) => `/org/${orgId}/shop/${shopId}/customers/${customerId}`,
    
    // Analytics
    analytics: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/analytics`,
    
    // Shipping & Payments
    shipping: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/shipping`,
    payments: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/payments`,
    reviews: (orgId: string, shopId: string) => `/org/${orgId}/shop/${shopId}/reviews`,
  };

  /**
   * Super admin routes
   */
  superAdmin = {
    dashboard: () => '/super-admin/dashboard',
    organizations: () => '/super-admin/organizations',
    createOrganization: () => '/super-admin/organizations/create',
    editOrganization: (orgId: string) => `/super-admin/organizations/${orgId}/edit`,
    analytics: () => '/super-admin/analytics',
    settings: () => '/super-admin/settings',
  };

  /**
   * Auth routes
   */
  auth = {
    login: () => '/login',
    logout: () => '/logout',
    register: () => '/register',
    forgotPassword: () => '/forgot-password',
    resetPassword: (token: string) => `/reset-password/${token}`,
  };

  /**
   * Generic route builder for custom routes
   */
  build(template: string, params: RouteParams): string {
    let url = template;
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url = url.replace(`:${key}`, value);
      }
    });
    
    return url;
  }

  /**
   * Check if we're in a shop context and get IDs
   */
  getShopContext(): { organizationId?: string; shopId?: string } {
    const path = window.location.pathname;
    const match = path.match(/\/org\/([^\/]+)\/shop\/([^\/]+)/);
    
    if (match) {
      return {
        organizationId: match[1],
        shopId: match[2],
      };
    }
    
    return {};
  }

  /**
   * Get organization context
   */
  getOrganizationContext(): { organizationId?: string } {
    const path = window.location.pathname;
    const match = path.match(/\/org\/([^\/]+)/);
    
    if (match) {
      return {
        organizationId: match[1],
      };
    }
    
    return {};
  }
}

// Export singleton instance
export const routes = new RouteHelper();

// Type-safe route hook for React components
export function useRoutes() {
  return routes;
}

// Helper to get current context
export function useRouteContext() {
  const shopContext = routes.getShopContext();
  const orgContext = routes.getOrganizationContext();
  
  return {
    ...orgContext,
    ...shopContext,
    hasShop: !!shopContext.shopId,
    hasOrganization: !!orgContext.organizationId,
  };
}