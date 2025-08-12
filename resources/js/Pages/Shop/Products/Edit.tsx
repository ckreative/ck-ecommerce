import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import ShopLayout from '@/Layouts/ShopLayout';
import { FormTemplate } from '@/templates/FormTemplate';
import { Button } from '@/catalyst/button';
import { Field, Label, ErrorMessage } from '@/catalyst/fieldset';
import { Input } from '@/catalyst/input';
import { Textarea } from '@/catalyst/textarea';
import { Select } from '@/catalyst/select';
import { Checkbox } from '@/catalyst/checkbox';
import { Divider } from '@/catalyst/divider';
import { 
  updateProductSchema, 
  type UpdateProductData,
  type ProductDisplay 
} from '@/schemas';

interface Category {
  id: string;
  name: string;
}

interface Design {
  id: string;
  name: string;
  status: string;
}

interface EditProductProps {
  organization: {
    id: string;
    name: string;
  };
  shop: {
    id: string;
    name: string;
  };
  product: ProductDisplay & {
    category?: Category;
    designs?: Design[];
  };
  categories: Category[];
  designs: Design[];
}

export default function EditProduct({ 
  organization, 
  shop, 
  product, 
  categories = [], 
  designs = [] 
}: EditProductProps) {
  const [isArchiving, setIsArchiving] = useState(false);
  
  const { data, setData, patch, processing, errors, wasSuccessful } = useForm<UpdateProductData>({
    name: product.name || '',
    description: product.description || '',
    sku: product.sku || '',
    price: product.price || 0,
    cost: product.cost || 0,
    stock_quantity: product.stock_quantity || 0,
    low_stock_threshold: product.low_stock_threshold || 10,
    status: product.status || 'draft',
    category_id: product.category?.id || '',
    track_inventory: product.track_inventory ?? true,
    allow_backorder: product.allow_backorder ?? false,
    is_archived: product.is_archived ?? false,
    design_ids: product.designs?.map(d => d.id) || [],
  });

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate with Zod before submitting
    const validation = updateProductSchema.safeParse(data);
    if (!validation.success) {
      // Let Laravel validation handle the errors
      console.warn('Client validation failed:', validation.error.issues);
    }
    
    patch(route('shop.products.update', [organization.id, shop.id, product.id]));
  };

  // Handle design toggle
  const handleDesignToggle = (designId: string) => {
    if (data.design_ids?.includes(designId)) {
      setData('design_ids', data.design_ids.filter(id => id !== designId));
    } else {
      setData('design_ids', [...(data.design_ids || []), designId]);
    }
  };

  // Handle archive/restore
  const handleArchiveToggle = () => {
    setIsArchiving(true);
    const action = product.is_archived ? 'restore' : 'archive';
    
    router.post(
      route(`shop.products.${action}`, [organization.id, shop.id, product.id]),
      {},
      {
        onSuccess: () => {
          setIsArchiving(false);
        },
        onError: () => {
          setIsArchiving(false);
        }
      }
    );
  };

  // Handle cancel
  const handleCancel = () => {
    router.visit(route('shop.products.index', [organization.id, shop.id]));
  };

  // Form fields
  const formFields = (
    <div className="space-y-6">
      {/* Basic Information */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field>
          <Label htmlFor="name">Product Name *</Label>
          <Input
            id="name"
            value={data.name}
            onChange={e => setData('name', e.target.value)}
            required
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
          />
          {errors.name && (
            <ErrorMessage id="name-error">{errors.name}</ErrorMessage>
          )}
        </Field>

        <Field>
          <Label htmlFor="sku">SKU *</Label>
          <Input
            id="sku"
            value={data.sku}
            onChange={e => setData('sku', e.target.value)}
            required
            placeholder="PROD-001"
            aria-invalid={!!errors.sku}
            aria-describedby={errors.sku ? 'sku-error' : undefined}
          />
          {errors.sku && (
            <ErrorMessage id="sku-error">{errors.sku}</ErrorMessage>
          )}
        </Field>
      </div>

      {/* Description */}
      <Field>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={data.description || ''}
          onChange={e => setData('description', e.target.value)}
          rows={4}
          aria-invalid={!!errors.description}
          aria-describedby={errors.description ? 'description-error' : undefined}
        />
        {errors.description && (
          <ErrorMessage id="description-error">{errors.description}</ErrorMessage>
        )}
      </Field>

      {/* Pricing */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field>
          <Label htmlFor="price">Price ($) *</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            min="0"
            value={data.price}
            onChange={e => setData('price', parseFloat(e.target.value) || 0)}
            required
            aria-invalid={!!errors.price}
            aria-describedby={errors.price ? 'price-error' : undefined}
          />
          {errors.price && (
            <ErrorMessage id="price-error">{errors.price}</ErrorMessage>
          )}
        </Field>

        <Field>
          <Label htmlFor="cost">Cost ($)</Label>
          <Input
            id="cost"
            type="number"
            step="0.01"
            min="0"
            value={data.cost || ''}
            onChange={e => setData('cost', parseFloat(e.target.value) || 0)}
            aria-invalid={!!errors.cost}
            aria-describedby={errors.cost ? 'cost-error' : undefined}
          />
          {errors.cost && (
            <ErrorMessage id="cost-error">{errors.cost}</ErrorMessage>
          )}
        </Field>
      </div>

      {/* Inventory */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field>
          <Label htmlFor="stock_quantity">Stock Quantity</Label>
          <Input
            id="stock_quantity"
            type="number"
            min="0"
            value={data.stock_quantity || ''}
            onChange={e => setData('stock_quantity', parseInt(e.target.value) || 0)}
            disabled={!data.track_inventory}
            aria-invalid={!!errors.stock_quantity}
            aria-describedby={errors.stock_quantity ? 'stock-error' : undefined}
          />
          {errors.stock_quantity && (
            <ErrorMessage id="stock-error">{errors.stock_quantity}</ErrorMessage>
          )}
        </Field>

        <Field>
          <Label htmlFor="low_stock_threshold">Low Stock Threshold</Label>
          <Input
            id="low_stock_threshold"
            type="number"
            min="0"
            value={data.low_stock_threshold || 10}
            onChange={e => setData('low_stock_threshold', parseInt(e.target.value) || 10)}
            disabled={!data.track_inventory}
            aria-invalid={!!errors.low_stock_threshold}
            aria-describedby={errors.low_stock_threshold ? 'threshold-error' : undefined}
          />
          {errors.low_stock_threshold && (
            <ErrorMessage id="threshold-error">{errors.low_stock_threshold}</ErrorMessage>
          )}
        </Field>
      </div>

      {/* Status and Category */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field>
          <Label htmlFor="status">Status *</Label>
          <Select
            id="status"
            value={data.status}
            onChange={e => setData('status', e.target.value as any)}
            aria-invalid={!!errors.status}
            aria-describedby={errors.status ? 'status-error' : undefined}
          >
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          {errors.status && (
            <ErrorMessage id="status-error">{errors.status}</ErrorMessage>
          )}
        </Field>

        <Field>
          <Label htmlFor="category_id">Category</Label>
          <Select
            id="category_id"
            value={data.category_id || ''}
            onChange={e => setData('category_id', e.target.value || null)}
            aria-invalid={!!errors.category_id}
            aria-describedby={errors.category_id ? 'category-error' : undefined}
          >
            <option value="">Select a category</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          {errors.category_id && (
            <ErrorMessage id="category-error">{errors.category_id}</ErrorMessage>
          )}
        </Field>
      </div>

      {/* Inventory Settings */}
      <div className="space-y-4">
        <Field>
          <Label>
            <Checkbox
              checked={data.track_inventory}
              onChange={e => setData('track_inventory', e.target.checked)}
            />
            <span className="ml-2">Track inventory</span>
          </Label>
        </Field>

        <Field>
          <Label>
            <Checkbox
              checked={data.allow_backorder}
              onChange={e => setData('allow_backorder', e.target.checked)}
              disabled={!data.track_inventory}
            />
            <span className="ml-2">Allow backorder</span>
          </Label>
        </Field>

        <Field>
          <Label>
            <Checkbox
              checked={data.is_archived}
              onChange={e => setData('is_archived', e.target.checked)}
            />
            <span className="ml-2">Is archived</span>
          </Label>
        </Field>
      </div>

      {/* Associated Designs */}
      {designs.length > 0 && (
        <Field>
          <Label>Associated Designs</Label>
          <div className="mt-2 space-y-2 max-h-48 overflow-y-auto">
            {designs.map(design => (
              <label key={design.id} className="flex items-center">
                <input
                  type="checkbox"
                  className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500 dark:bg-zinc-800 dark:border-zinc-600"
                  checked={data.design_ids?.includes(design.id) || false}
                  onChange={() => handleDesignToggle(design.id)}
                />
                <span className="ml-2 text-sm text-zinc-700 dark:text-zinc-300">
                  {design.name}
                  {design.status === 'pending' && (
                    <span className="ml-1 text-xs text-amber-600 dark:text-amber-400">
                      (Pending)
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
          {errors.design_ids && (
            <ErrorMessage>{errors.design_ids}</ErrorMessage>
          )}
        </Field>
      )}
    </div>
  );

  // Form actions
  const formActions = (
    <div className="flex justify-between">
      <div>
        <Button
          type="button"
          color={product.is_archived ? "green" : "red"}
          outline
          onClick={handleArchiveToggle}
          disabled={isArchiving}
        >
          {isArchiving 
            ? (product.is_archived ? 'Restoring...' : 'Archiving...') 
            : (product.is_archived ? 'Restore Product' : 'Archive Product')
          }
        </Button>
      </div>
      
      <div className="flex space-x-3">
        <Button
          type="button"
          color="zinc"
          outline
          onClick={handleCancel}
        >
          Cancel
        </Button>
        <Button 
          type="submit" 
          color="blue" 
          disabled={processing}
        >
          {processing ? 'Updating...' : 'Update Product'}
        </Button>
      </div>
    </div>
  );

  return (
    <ShopLayout>
      <Head title={`Edit Product - ${product.name}`} />
      
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg p-6">
          <FormTemplate
            title={`Edit Product: ${product.name}`}
            description="Update product information, pricing, and inventory settings"
            onSubmit={handleSubmit}
            fields={formFields}
            actions={formActions}
            errors={errors}
          />
        </div>
      </div>
    </ShopLayout>
  );
}