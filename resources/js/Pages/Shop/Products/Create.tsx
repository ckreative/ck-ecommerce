import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import ShopLayout from '@/Layouts/ShopLayout';
import { Button } from '@/catalyst/button';
import { Field, Label, ErrorMessage } from '@/catalyst/fieldset';
import { Input } from '@/catalyst/input';
import { Textarea } from '@/catalyst/textarea';
import { Select } from '@/catalyst/select';
import { Heading } from '@/catalyst/heading';
import { Text } from '@/catalyst/text';
import { Divider } from '@/catalyst/divider';

interface Category {
  id: string;
  name: string;
}

interface Design {
  id: string;
  name: string;
  status: string;
}

interface CreateProductProps {
  organization: {
    id: string;
    name: string;
  };
  shop: {
    id: string;
    name: string;
  };
  categories: Category[];
  designs: Design[];
}

export default function CreateProduct({ organization, shop, categories = [], designs = [] }: CreateProductProps) {
  const { data, setData, post, processing, errors } = useForm({
    name: '',
    description: '',
    sku: '',
    price: '',
    cost: '',
    stock_quantity: '',
    status: 'draft',
    category_id: '',
    design_ids: [] as string[],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    post(route('shop.products.store', [organization.id, shop.id]));
  };

  const handleDesignToggle = (designId: string) => {
    if (data.design_ids.includes(designId)) {
      setData('design_ids', data.design_ids.filter(id => id !== designId));
    } else {
      setData('design_ids', [...data.design_ids, designId]);
    }
  };

  return (
    <ShopLayout>
      <Head title="Create Product" />
      
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
          <form onSubmit={handleSubmit} className="px-4 py-5 sm:p-6">
            <div className="mb-6">
              <Heading level={1}>Create New Product</Heading>
              <Text className="mt-1">Add a new product to your catalog</Text>
            </div>
            
            <Divider className="mb-6" />
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="name">Product Name</Label>
                  <Input
                    id="name"
                    value={data.name}
                    onChange={e => setData('name', e.target.value)}
                    required
                  />
                  {errors.name && <ErrorMessage>{errors.name}</ErrorMessage>}
                </Field>

                <Field>
                  <Label htmlFor="sku">SKU</Label>
                  <Input
                    id="sku"
                    value={data.sku}
                    onChange={e => setData('sku', e.target.value)}
                    required
                    placeholder="PROD-001"
                  />
                  {errors.sku && <ErrorMessage>{errors.sku}</ErrorMessage>}
                </Field>
              </div>

              <Field>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={data.description}
                  onChange={e => setData('description', e.target.value)}
                  rows={4}
                />
                {errors.description && <ErrorMessage>{errors.description}</ErrorMessage>}
              </Field>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                <Field>
                  <Label htmlFor="price">Price ($)</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={data.price}
                    onChange={e => setData('price', e.target.value)}
                    required
                  />
                  {errors.price && <ErrorMessage>{errors.price}</ErrorMessage>}
                </Field>

                <Field>
                  <Label htmlFor="cost">Cost ($)</Label>
                  <Input
                    id="cost"
                    type="number"
                    step="0.01"
                    min="0"
                    value={data.cost}
                    onChange={e => setData('cost', e.target.value)}
                  />
                  {errors.cost && <ErrorMessage>{errors.cost}</ErrorMessage>}
                </Field>

                <Field>
                  <Label htmlFor="stock_quantity">Stock Quantity</Label>
                  <Input
                    id="stock_quantity"
                    type="number"
                    min="0"
                    value={data.stock_quantity}
                    onChange={e => setData('stock_quantity', e.target.value)}
                  />
                  {errors.stock_quantity && <ErrorMessage>{errors.stock_quantity}</ErrorMessage>}
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    id="status"
                    value={data.status}
                    onChange={e => setData('status', e.target.value)}
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                  {errors.status && <ErrorMessage>{errors.status}</ErrorMessage>}
                </Field>

                <Field>
                  <Label htmlFor="category_id">Category</Label>
                  <Select
                    id="category_id"
                    value={data.category_id}
                    onChange={e => setData('category_id', e.target.value)}
                  >
                    <option value="">Select a category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </Select>
                  {errors.category_id && <ErrorMessage>{errors.category_id}</ErrorMessage>}
                </Field>
              </div>

              {designs.length > 0 && (
                <Field>
                  <Label>Associated Designs</Label>
                  <div className="mt-2 space-y-2">
                    {designs.map(design => (
                      <label key={design.id} className="flex items-center">
                        <input
                          type="checkbox"
                          className="rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                          checked={data.design_ids.includes(design.id)}
                          onChange={() => handleDesignToggle(design.id)}
                        />
                        <span className="ml-2 text-sm text-zinc-700 dark:text-zinc-300">
                          {design.name}
                        </span>
                      </label>
                    ))}
                  </div>
                  {errors.design_ids && <ErrorMessage>{errors.design_ids}</ErrorMessage>}
                </Field>
              )}
            </div>

            <Divider className="my-6" />

            <div className="flex justify-end space-x-3">
              <Button
                type="button"
                color="zinc"
                outline
                onClick={() => router.visit(route('shop.products.index', [organization.id, shop.id]))}
              >
                Cancel
              </Button>
              <Button type="submit" color="blue" disabled={processing}>
                {processing ? 'Creating...' : 'Create Product'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </ShopLayout>
  );
}