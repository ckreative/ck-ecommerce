import React from 'react';
import { Head, router } from '@inertiajs/react';
import ShopLayout from '@/Layouts/ShopLayout';
import { Button } from '@/catalyst/button';
import { Badge } from '@/catalyst/badge';
import { TableTemplate } from '@/templates';
import type { ColumnDefinition, ActionData } from '@/templates/types';
import { Text } from '@/catalyst/text';

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock_quantity: number;
  status: string;
  is_archived: boolean;
  stock_status: string;
  formatted_price: string;
  created_at: string;
}

interface ProductIndexProps {
  organization: {
    id: string;
    name: string;
  };
  shop: {
    id: string;
    name: string;
  };
  products: {
    data: Product[];
    meta: {
      current_page: number;
      last_page: number;
      total: number;
    };
  };
}

export default function ProductIndex({ organization = { id: '', name: '' }, shop = { id: '', name: '' }, products = { data: [], meta: { current_page: 1, last_page: 1, total: 0 } } }: ProductIndexProps) {
  // Use the props directly since we have defaults in the parameters
  const safeOrganization = organization;
  const safeShop = shop;
  const safeProducts = products;

  // Debug logging
  console.log('ProductIndex props:', { organization, shop, products });

  const handleArchive = (productId: string) => {
    if (!safeOrganization.id || !safeShop.id) return;
    
    if (confirm('Are you sure you want to archive this product?')) {
      router.post(`/org/${safeOrganization.id}/shop/${safeShop.id}/products/${productId}/archive`, {}, {
        onSuccess: () => {
          // Product list will refresh automatically
        }
      });
    }
  };

  const handleRestore = (productId: string) => {
    if (!safeOrganization.id || !safeShop.id) return;
    
    router.post(`/org/${safeOrganization.id}/shop/${safeShop.id}/products/${productId}/restore`, {}, {
      onSuccess: () => {
        // Product list will refresh automatically  
      }
    });
  };

  const getStatusBadge = (product: Product) => {
    if (product.is_archived) {
      return <Badge color="red">Archived</Badge>;
    }
    
    const statusColors = {
      active: 'green',
      inactive: 'yellow',
      draft: 'gray'
    };
    
    return <Badge color={statusColors[product.status] || 'gray'}>{product.status}</Badge>;
  };

  const getStockBadge = (stockStatus: string) => {
    const colors = {
      in_stock: 'green',
      low_stock: 'yellow',
      out_of_stock: 'red',
      unlimited: 'blue',
      backorder: 'purple'
    };
    
    return <Badge color={colors[stockStatus] || 'gray'}>{stockStatus.replace('_', ' ')}</Badge>;
  };

  // Define table columns
  const columns: ColumnDefinition[] = [
    {
      key: 'name',
      label: 'Product',
      render: (value, product: Product) => (
        <div>
          <Text className="font-medium">{product.name}</Text>
          <Text className="text-sm text-zinc-500">Created {new Date(product.created_at).toLocaleDateString()}</Text>
        </div>
      )
    },
    {
      key: 'sku',
      label: 'SKU',
      render: (value) => (
        <code className="text-sm bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
          {value}
        </code>
      )
    },
    {
      key: 'formatted_price',
      label: 'Price',
      render: (value) => <Text className="font-semibold">{value}</Text>
    },
    {
      key: 'stock_quantity',
      label: 'Stock',
      render: (value, product: Product) => (
        <div className="flex items-center space-x-2">
          <Text className="text-sm">{value}</Text>
          {getStockBadge(product.stock_status)}
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (value, product: Product) => getStatusBadge(product)
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (value, product: Product) => (
        <div className="flex space-x-2">
          <Button 
            size="sm" 
            outline 
            href={safeOrganization.id && safeShop.id ? `/org/${safeOrganization.id}/shop/${safeShop.id}/products/${product.id}/edit` : '#'}
          >
            Edit
          </Button>
          {product.is_archived ? (
            <Button 
              size="sm" 
              color="green" 
              outline
              onClick={() => handleRestore(product.id)}
            >
              Restore
            </Button>
          ) : (
            <Button 
              size="sm" 
              color="red" 
              outline
              onClick={() => handleArchive(product.id)}
            >
              Archive
            </Button>
          )}
        </div>
      )
    }
  ];

  // Define table actions
  const actions: ActionData[] = [
    {
      label: 'Import Categories',
      href: safeOrganization.id && safeShop.id ? `/org/${safeOrganization.id}/shop/${safeShop.id}/categories/import` : '#',
      variant: 'outline'
    },
    {
      label: 'Bulk Actions',
      variant: 'outline'
    },
    {
      label: 'Add Product',
      href: safeOrganization.id && safeShop.id ? `/org/${safeOrganization.id}/shop/${safeShop.id}/products/create` : '#',
      variant: 'primary'
    }
  ];

  // Stats component
  const statsComponent = (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-zinc-50 dark:bg-zinc-800 p-4 rounded-lg">
        <Text className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Total Products</Text>
        <Text className="text-2xl font-bold mt-1">{safeProducts.meta.total}</Text>
      </div>
      <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
        <Text className="text-sm font-medium text-green-600 dark:text-green-400">In Stock</Text>
        <Text className="text-2xl font-bold mt-1 text-green-700 dark:text-green-300">
          {safeProducts.data.filter(p => p.stock_status === 'in_stock').length}
        </Text>
      </div>
      <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
        <Text className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Low Stock</Text>
        <Text className="text-2xl font-bold mt-1 text-yellow-700 dark:text-yellow-300">
          {safeProducts.data.filter(p => p.stock_status === 'low_stock').length}
        </Text>
      </div>
      <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
        <Text className="text-sm font-medium text-red-600 dark:text-red-400">Archived</Text>
        <Text className="text-2xl font-bold mt-1 text-red-700 dark:text-red-300">
          {safeProducts.data.filter(p => p.is_archived).length}
        </Text>
      </div>
    </div>
  );

  return (
    <ShopLayout organization={organization} shop={shop}>
      <Head title="Products" />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            {statsComponent}
            
            <TableTemplate
              title="Products"
              description="Manage your product catalog with archive functionality"
              data={safeProducts.data}
              columns={columns}
              actions={actions}
            />
            
            {safeProducts.data.length === 0 && (
              <div className="text-center py-12">
                <Text className="text-zinc-500">No products found. Start by adding your first product.</Text>
                <Button className="mt-4" color="blue" href={safeOrganization.id && safeShop.id ? `/org/${safeOrganization.id}/shop/${safeShop.id}/products/create` : '#'}>
                  Add Product
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </ShopLayout>
  );
}