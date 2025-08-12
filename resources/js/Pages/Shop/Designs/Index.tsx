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
import { Input } from '@/catalyst/input';

interface Design {
  id: string;
  name: string;
  description: string | null;
  file_path: string;
  file_url: string;
  designer: {
    id: string;
    name: string;
    email: string;
  };
  approval_status: string;
  commission_rate: number | null;
  total_earnings: number;
  products_count: number;
  orders_count: number;
  approved_at: string | null;
  approved_by: { name: string } | null;
  rejected_at: string | null;
  rejected_by: { name: string } | null;
  rejection_reason: string | null;
  created_at: string;
}

interface DesignIndexProps {
  designs: {
    data: Design[];
    meta: {
      current_page: number;
      last_page: number;
      total: number;
    };
  };
  stats: {
    total_designs: number;
    pending_approval: number;
    approved_designs: number;
    total_earnings: number;
  };
  approvalQueue: Design[];
  designers: Array<{
    id: string;
    name: string;
    designs_count: number;
    total_earnings: number;
  }>;
}

export default function DesignIndex({ designs, stats, approvalQueue, designers }: DesignIndexProps) {
  const [approvalDialog, setApprovalDialog] = useState<{
    isOpen: boolean;
    designId: string | null;
    action: 'approve' | 'reject' | null;
    commissionRate: string;
    notes: string;
    rejectionReason: string;
  }>({
    isOpen: false,
    designId: null,
    action: null,
    commissionRate: '10',
    notes: '',
    rejectionReason: ''
  });

  const handleApproval = (designId: string, action: 'approve' | 'reject') => {
    setApprovalDialog({
      isOpen: true,
      designId,
      action,
      commissionRate: '10',
      notes: '',
      rejectionReason: ''
    });
  };

  const submitApproval = () => {
    if (!approvalDialog.designId || !approvalDialog.action) return;

    const endpoint = approvalDialog.action === 'approve' 
      ? route('shop.designs.approve', approvalDialog.designId)
      : route('shop.designs.reject', approvalDialog.designId);

    const data = approvalDialog.action === 'approve' 
      ? {
          commission_rate: parseFloat(approvalDialog.commissionRate),
          approval_notes: approvalDialog.notes
        }
      : {
          rejection_reason: approvalDialog.rejectionReason,
          approval_notes: approvalDialog.notes
        };

    router.post(endpoint, data, {
      onSuccess: () => {
        setApprovalDialog({ 
          isOpen: false, 
          designId: null, 
          action: null, 
          commissionRate: '10', 
          notes: '', 
          rejectionReason: '' 
        });
      }
    });
  };

  const getApprovalBadge = (design: Design) => {
    switch (design.approval_status) {
      case 'pending':
        return <Badge color="yellow">Pending Review</Badge>;
      case 'approved':
        return <Badge color="green">Approved</Badge>;
      case 'rejected':
        return <Badge color="red">Rejected</Badge>;
      default:
        return <Badge color="gray">Unknown</Badge>;
    }
  };

  const getEarningsBadge = (earnings: number) => {
    if (earnings === 0) {
      return <Badge color="gray">$0.00</Badge>;
    }
    return <Badge color="green">${earnings.toFixed(2)}</Badge>;
  };

  return (
    <ShopLayout>
      <Head title="Designs" />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <Heading level={1}>Designs</Heading>
                <Text className="mt-1">Manage design approval workflow and track earnings</Text>
              </div>
              <div className="flex space-x-3">
                <Button color="purple" outline href={route('shop.designs.earnings')}>
                  Earnings Report
                </Button>
                <Button color="green" outline>
                  Bulk Approve
                </Button>
                <Button color="blue" href={route('shop.designs.create')}>
                  Upload Design
                </Button>
              </div>
            </div>
            
            <Divider className="mb-6" />
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-zinc-50 dark:bg-zinc-800 p-4 rounded-lg">
                <Text className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Total Designs</Text>
                <Text className="text-2xl font-bold mt-1">{stats.total_designs}</Text>
              </div>
              <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Pending Approval</Text>
                <Text className="text-2xl font-bold mt-1 text-yellow-700 dark:text-yellow-300">
                  {stats.pending_approval}
                </Text>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-green-600 dark:text-green-400">Approved</Text>
                <Text className="text-2xl font-bold mt-1 text-green-700 dark:text-green-300">
                  {stats.approved_designs}
                </Text>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                <Text className="text-sm font-medium text-purple-600 dark:text-purple-400">Total Earnings</Text>
                <Text className="text-2xl font-bold mt-1 text-purple-700 dark:text-purple-300">
                  ${stats.total_earnings.toFixed(2)}
                </Text>
              </div>
            </div>

            {/* Approval Queue */}
            {approvalQueue.length > 0 && (
              <div className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 p-4 rounded-lg mb-6">
                <div className="flex justify-between items-center mb-3">
                  <Text className="font-semibold text-yellow-800 dark:text-yellow-300">
                    Approval Queue ({approvalQueue.length} designs)
                  </Text>
                  <Button size="sm" color="yellow" outline>
                    Review All
                  </Button>
                </div>
                <div className="flex space-x-4 overflow-x-auto">
                  {approvalQueue.slice(0, 3).map((design) => (
                    <div key={design.id} className="flex-shrink-0 bg-white dark:bg-zinc-800 p-3 rounded border">
                      <Text className="font-medium text-sm">{design.name}</Text>
                      <Text className="text-xs text-zinc-500">by {design.designer.name}</Text>
                      <div className="flex space-x-2 mt-2">
                        <Button size="sm" color="green" onClick={() => handleApproval(design.id, 'approve')}>
                          Approve
                        </Button>
                        <Button size="sm" color="red" outline onClick={() => handleApproval(design.id, 'reject')}>
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Design</TableHead>
                  <TableHead>Designer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Commission</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Earnings</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {designs.data.map((design) => (
                  <TableRow key={design.id}>
                    <TableCell>
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          <img 
                            src={design.file_url} 
                            alt={design.name}
                            className="h-12 w-12 rounded-lg object-cover bg-zinc-100 dark:bg-zinc-800"
                          />
                        </div>
                        <div>
                          <Text className="font-medium">{design.name}</Text>
                          <Text className="text-sm text-zinc-500">
                            {new Date(design.created_at).toLocaleDateString()}
                          </Text>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <Text className="font-medium">{design.designer.name}</Text>
                        <Text className="text-sm text-zinc-500">{design.designer.email}</Text>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getApprovalBadge(design)}
                    </TableCell>
                    <TableCell>
                      {design.commission_rate ? (
                        <Text className="font-semibold">{design.commission_rate}%</Text>
                      ) : (
                        <Text className="text-zinc-400">N/A</Text>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <Text>{design.products_count} products</Text>
                        <Text className="text-zinc-500">{design.orders_count} orders</Text>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getEarningsBadge(design.total_earnings)}
                    </TableCell>
                    <TableCell>
                      <div className="flex space-x-2">
                        <Button 
                          size="sm" 
                          outline
                          href={route('shop.designs.show', design.id)}
                        >
                          View
                        </Button>
                        {design.approval_status === 'pending' && (
                          <>
                            <Button 
                              size="sm" 
                              color="green"
                              onClick={() => handleApproval(design.id, 'approve')}
                            >
                              Approve
                            </Button>
                            <Button 
                              size="sm" 
                              color="red" 
                              outline
                              onClick={() => handleApproval(design.id, 'reject')}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {designs.data.length === 0 && (
              <div className="text-center py-12">
                <Text className="text-zinc-500">No designs found. Start by uploading your first design.</Text>
                <Button className="mt-4" color="blue" href={route('shop.designs.create')}>
                  Upload Design
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Approval Dialog */}
      <Dialog open={approvalDialog.isOpen} onClose={() => setApprovalDialog(prev => ({ ...prev, isOpen: false }))}>
        <DialogTitle>
          {approvalDialog.action === 'approve' ? 'Approve Design' : 'Reject Design'}
        </DialogTitle>
        <DialogDescription>
          {approvalDialog.action === 'approve' 
            ? 'Set commission rate and approval notes.' 
            : 'Provide rejection reason and notes.'}
        </DialogDescription>
        <DialogBody className="space-y-4">
          {approvalDialog.action === 'approve' && (
            <div>
              <label className="block text-sm font-medium mb-2">Commission Rate (%)</label>
              <Input
                type="number"
                value={approvalDialog.commissionRate}
                onChange={(e) => setApprovalDialog(prev => ({ ...prev, commissionRate: e.target.value }))}
                min="0"
                max="50"
                step="0.5"
                placeholder="10"
              />
            </div>
          )}
          {approvalDialog.action === 'reject' && (
            <div>
              <label className="block text-sm font-medium mb-2">Rejection Reason</label>
              <Input
                value={approvalDialog.rejectionReason}
                onChange={(e) => setApprovalDialog(prev => ({ ...prev, rejectionReason: e.target.value }))}
                placeholder="e.g., Copyright infringement, Quality issues, etc."
                required
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium mb-2">Notes (Optional)</label>
            <Textarea
              value={approvalDialog.notes}
              onChange={(e) => setApprovalDialog(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Add any additional notes..."
              rows={3}
            />
          </div>
        </DialogBody>
        <DialogActions>
          <Button 
            color="zinc" 
            outline 
            onClick={() => setApprovalDialog(prev => ({ ...prev, isOpen: false }))}
          >
            Cancel
          </Button>
          <Button 
            color={approvalDialog.action === 'approve' ? 'green' : 'red'} 
            onClick={submitApproval}
          >
            {approvalDialog.action === 'approve' ? 'Approve' : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>
    </ShopLayout>
  );
}