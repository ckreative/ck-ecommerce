import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import ShopLayout from '@/Layouts/ShopLayout';
import { Button } from '@/catalyst/button';
import { Badge } from '@/catalyst/badge';
import { TableTemplate } from '@/templates';
import { Heading } from '@/catalyst/heading';
import { Text } from '@/catalyst/text';
import { Divider } from '@/catalyst/divider';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  segment: string;
  status: string;
  order_count: number;
  lifetime_value: number;
  average_order_value: number;
  last_order_at: string | null;
  is_archived: boolean;
  archived_at: string | null;
  archived_reason: string | null;
  created_at: string;
}

interface CustomerIndexProps {
  customers: {
    data: Customer[];
    meta: {
      current_page: number;
      last_page: number;
      total: number;
    };
  };
  stats: {
    total_customers: number;
    active_customers: number;
    archived_customers: number;
    total_lifetime_value: number;
  };
  segments: {
    vip: number;
    returning: number;
    new: number;
    at_risk: number;
  };
}

export default function CustomerIndex({ customers, stats, segments }: CustomerIndexProps) {
  const handleArchive = (customerId: string) => {
    const reason = prompt('Please provide a reason for archiving this customer:');
    if (reason) {
      router.post(route('shop.customers.archive', customerId), { reason }, {
        onSuccess: () => {
          // Customer list will refresh automatically
        }
      });
    }
  };

  const handleRestore = (customerId: string) => {
    router.post(route('shop.customers.restore', customerId), {}, {
      onSuccess: () => {
        // Customer list will refresh automatically  
      }
    });
  };

  const getSegmentBadge = (segment: string) => {
    const colors = {
      vip: 'purple',
      returning: 'green',
      new: 'blue',
      at_risk: 'red'
    };
    const labels = {
      vip: 'VIP',
      returning: 'Returning',
      new: 'New',
      at_risk: 'At Risk'
    };
    return <Badge color={colors[segment] || 'gray'}>{labels[segment] || segment}</Badge>;
  };

  const getStatusBadge = (customer: Customer) => {
    if (customer.is_archived) {
      return <Badge color="red">Archived</Badge>;
    }
    return <Badge color="green">Active</Badge>;
  };

  return (
    <ShopLayout>
      <Head title="Customers" />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <Heading level={1}>Customers</Heading>
                <Text className="mt-1">Manage customers with segmentation and archive functionality</Text>
              </div>
              <div className="flex space-x-3">
                <Button color="purple" outline href={route('shop.customers.segments')}>
                  Segment Analysis
                </Button>
                <Button color="green" outline>
                  Export List
                </Button>
                <Button color="blue" href={route('shop.customers.create')}>
                  Add Customer
                </Button>
              </div>
            </div>
            
            <Divider className="mb-6" />
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-zinc-50 dark:bg-zinc-800 p-4 rounded-lg">
                <Text className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Total Customers</Text>
                <Text className="text-2xl font-bold mt-1">{stats.total_customers}</Text>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-green-600 dark:text-green-400">Active</Text>
                <Text className="text-2xl font-bold mt-1 text-green-700 dark:text-green-300">
                  {stats.active_customers}
                </Text>
              </div>
              <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-red-600 dark:text-red-400">Archived</Text>
                <Text className="text-2xl font-bold mt-1 text-red-700 dark:text-red-300">
                  {stats.archived_customers}
                </Text>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-blue-600 dark:text-blue-400">Total LTV</Text>
                <Text className="text-2xl font-bold mt-1 text-blue-700 dark:text-blue-300">
                  ${stats.total_lifetime_value.toFixed(2)}
                </Text>
              </div>
            </div>

            {/* Segment Breakdown */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-4 rounded-lg mb-6">
              <Text className="font-semibold text-purple-800 dark:text-purple-300 mb-3">Customer Segments</Text>
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center">
                  <Text className="text-2xl font-bold text-purple-600 dark:text-purple-400">{segments.vip}</Text>
                  <Text className="text-sm text-purple-700 dark:text-purple-300">VIP</Text>
                </div>
                <div className="text-center">
                  <Text className="text-2xl font-bold text-green-600 dark:text-green-400">{segments.returning}</Text>
                  <Text className="text-sm text-green-700 dark:text-green-300">Returning</Text>
                </div>
                <div className="text-center">
                  <Text className="text-2xl font-bold text-blue-600 dark:text-blue-400">{segments.new}</Text>
                  <Text className="text-sm text-blue-700 dark:text-blue-300">New</Text>
                </div>
                <div className="text-center">
                  <Text className="text-2xl font-bold text-red-600 dark:text-red-400">{segments.at_risk}</Text>
                  <Text className="text-sm text-red-700 dark:text-red-300">At Risk</Text>
                </div>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Segment</TableHead>
                  <TableHead>Orders</TableHead>
                  <TableHead>Lifetime Value</TableHead>
                  <TableHead>Avg Order</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.data.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <div>
                        <Text className="font-medium">{customer.name}</Text>
                        <Text className="text-sm text-zinc-500">
                          Joined {new Date(customer.created_at).toLocaleDateString()}
                        </Text>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <Text className="text-sm">{customer.email}</Text>
                        {customer.phone && (
                          <Text className="text-sm text-zinc-500">{customer.phone}</Text>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getSegmentBadge(customer.segment)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <Text className="font-semibold">{customer.order_count}</Text>
                        {customer.last_order_at && (
                          <Text className="text-xs text-zinc-500">
                            Last: {new Date(customer.last_order_at).toLocaleDateString()}
                          </Text>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Text className="font-semibold text-green-600">
                        ${customer.lifetime_value.toFixed(2)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text className="font-semibold">
                        ${customer.average_order_value.toFixed(2)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(customer)}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          outline
                          href={route('shop.customers.show', customer.id)}
                        >
                          View
                        </Button>
                        <Button 
                          size="sm" 
                          outline
                          href={route('shop.customers.edit', customer.id)}
                        >
                          Edit
                        </Button>
                        {customer.is_archived ? (
                          <Button 
                            size="sm" 
                            color="green" 
                            outline
                            onClick={() => handleRestore(customer.id)}
                          >
                            Restore
                          </Button>
                        ) : (
                          <Button 
                            size="sm" 
                            color="red" 
                            outline
                            onClick={() => handleArchive(customer.id)}
                          >
                            Archive
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {customers.data.length === 0 && (
              <div className="text-center py-12">
                <Text className="text-zinc-500">No customers found. Start by adding your first customer.</Text>
                <Button className="mt-4" color="blue" href={route('shop.customers.create')}>
                  Add Customer
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </ShopLayout>
  );
}