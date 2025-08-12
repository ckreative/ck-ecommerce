import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import ShopLayout from '@/Layouts/ShopLayout';
import { Button } from '@/catalyst/button';
import { Badge } from '@/catalyst/badge';
import { TableTemplate } from '@/templates';
import { Heading } from '@/catalyst/heading';
import { Text } from '@/catalyst/text';
import { Divider } from '@/catalyst/divider';
import { Dialog, DialogActions, DialogBody, DialogDescription, DialogTitle } from '@/catalyst/dialog';
import { Textarea } from '@/catalyst/textarea';

interface Order {
  id: string;
  order_number: string;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  status: string;
  payment_status: string;
  total_amount: number;
  commission_amount: number;
  reviewed_at: string | null;
  reviewed_by: { name: string } | null;
  created_at: string;
  commission_details: Array<{
    product: string;
    design: string;
    designer: string;
    commission_rate: number;
    commission_amount: number;
    status: string;
  }>;
}

interface OrderIndexProps {
  orders: {
    data: Order[];
    meta: {
      current_page: number;
      last_page: number;
      total: number;
    };
  };
  stats: {
    total_orders: number;
    pending_review: number;
    total_commission: number;
    monthly_commission: number;
  };
  commissionSummary: {
    total_earned: number;
    pending_payment: number;
    top_designers: Array<{
      name: string;
      earnings: number;
      orders: number;
    }>;
  };
}

export default function OrderIndex({ orders, stats, commissionSummary }: OrderIndexProps) {
  const [reviewDialog, setReviewDialog] = useState<{
    isOpen: boolean;
    orderId: string | null;
    notes: string;
    status: string;
  }>({
    isOpen: false,
    orderId: null,
    notes: '',
    status: 'processing'
  });

  const handleReview = (orderId: string) => {
    setReviewDialog({
      isOpen: true,
      orderId,
      notes: '',
      status: 'processing'
    });
  };

  const submitReview = () => {
    if (!reviewDialog.orderId) return;

    router.post(route('shop.orders.review', reviewDialog.orderId), {
      status: reviewDialog.status,
      notes: reviewDialog.notes
    }, {
      onSuccess: () => {
        setReviewDialog({ isOpen: false, orderId: null, notes: '', status: 'processing' });
      }
    });
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      pending: 'yellow',
      processing: 'blue',
      shipped: 'green',
      delivered: 'green',
      cancelled: 'red'
    };
    return <Badge color={colors[status] || 'gray'}>{status}</Badge>;
  };

  const getPaymentBadge = (status: string) => {
    const colors = {
      pending: 'yellow',
      paid: 'green',
      failed: 'red',
      refunded: 'purple'
    };
    return <Badge color={colors[status] || 'gray'}>{status}</Badge>;
  };

  return (
    <ShopLayout>
      <Head title="Orders" />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <Heading level={1}>Orders</Heading>
                <Text className="mt-1">Manage orders with review workflow and commission tracking</Text>
              </div>
              <div className="flex space-x-3">
                <Button color="blue" href={route('shop.orders.commission')}>
                  Commission Report
                </Button>
                <Button color="green" outline>
                  Bulk Review
                </Button>
              </div>
            </div>
            
            <Divider className="mb-6" />
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-zinc-50 dark:bg-zinc-800 p-4 rounded-lg">
                <Text className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Total Orders</Text>
                <Text className="text-2xl font-bold mt-1">{stats.total_orders}</Text>
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Pending Review</Text>
                <Text className="text-2xl font-bold mt-1 text-yellow-700 dark:text-yellow-300">
                  {stats.pending_review}
                </Text>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-green-600 dark:text-green-400">Total Commission</Text>
                <Text className="text-2xl font-bold mt-1 text-green-700 dark:text-green-300">
                  ${stats.total_commission.toFixed(2)}
                </Text>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-blue-600 dark:text-blue-400">Monthly Commission</Text>
                <Text className="text-2xl font-bold mt-1 text-blue-700 dark:text-blue-300">
                  ${stats.monthly_commission.toFixed(2)}
                </Text>
              </div>
            </div>

            {/* Commission Summary */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 p-4 rounded-lg mb-6">
              <div className="flex justify-between items-center">
                <div>
                  <Text className="font-semibold text-purple-800 dark:text-purple-300">Commission Summary</Text>
                  <Text className="text-sm text-purple-600 dark:text-purple-400">
                    Total Earned: ${commissionSummary.total_earned.toFixed(2)} | 
                    Pending: ${commissionSummary.pending_payment.toFixed(2)}
                  </Text>
                </div>
                <div className="text-right">
                  <Text className="text-sm text-purple-600 dark:text-purple-400">Top Designer</Text>
                  <Text className="font-semibold text-purple-800 dark:text-purple-300">
                    {commissionSummary.top_designers[0]?.name || 'N/A'}
                  </Text>
                </div>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Review</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.data.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div>
                        <Text className="font-medium">{order.order_number}</Text>
                        <Text className="text-sm text-zinc-500">
                          {new Date(order.created_at).toLocaleDateString()}
                        </Text>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <Text className="font-medium">{order.customer.name}</Text>
                        <Text className="text-sm text-zinc-500">{order.customer.email}</Text>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Text className="font-semibold">${order.total_amount.toFixed(2)}</Text>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Text className="font-semibold text-green-600">
                          ${order.commission_amount.toFixed(2)}
                        </Text>
                        {order.commission_details.length > 0 && (
                          <Badge color="purple" className="text-xs">
                            {order.commission_details.length} designs
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(order.status)}
                    </TableCell>
                    <TableCell>
                      {getPaymentBadge(order.payment_status)}
                    </TableCell>
                    <TableCell>
                      {order.reviewed_at ? (
                        <div>
                          <Badge color="green">Reviewed</Badge>
                          <Text className="text-xs text-zinc-500 mt-1">
                            by {order.reviewed_by?.name}
                          </Text>
                        </div>
                      ) : (
                        <Badge color="yellow">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          outline
                          href={route('shop.orders.show', order.id)}
                        >
                          View
                        </Button>
                        {!order.reviewed_at && (
                          <Button 
                            size="sm" 
                            color="blue"
                            onClick={() => handleReview(order.id)}
                          >
                            Review
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {orders.data.length === 0 && (
              <div className="text-center py-12">
                <Text className="text-zinc-500">No orders found.</Text>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Review Dialog */}
      <Dialog open={reviewDialog.isOpen} onClose={() => setReviewDialog(prev => ({ ...prev, isOpen: false }))}>
        <DialogTitle>Review Order</DialogTitle>
        <DialogDescription>
          Update the order status and add review notes.
        </DialogDescription>
        <DialogBody className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Status</label>
            <select 
              value={reviewDialog.status}
              onChange={(e) => setReviewDialog(prev => ({ ...prev, status: e.target.value }))}
              className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-zinc-800 dark:border-zinc-600"
            >
              <option value="processing">Approve - Processing</option>
              <option value="cancelled">Reject - Cancel</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Review Notes</label>
            <Textarea
              value={reviewDialog.notes}
              onChange={(e) => setReviewDialog(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Add notes about this review..."
              rows={3}
            />
          </div>
        </DialogBody>
        <DialogActions>
          <Button 
            color="zinc" 
            outline 
            onClick={() => setReviewDialog(prev => ({ ...prev, isOpen: false }))}
          >
            Cancel
          </Button>
          <Button color="blue" onClick={submitReview}>
            Submit Review
          </Button>
        </DialogActions>
      </Dialog>
    </ShopLayout>
  );
}