import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import ShopLayout from '@/Layouts/ShopLayout';
import { Button } from '@/catalyst/button';
import { Badge } from '@/catalyst/badge';
import { Heading } from '@/catalyst/heading';
import { Text } from '@/catalyst/text';
import { Divider } from '@/catalyst/divider';
import { Input } from '@/catalyst/input';
import { Textarea } from '@/catalyst/textarea';
import { Checkbox } from '@/catalyst/checkbox';
import { TableTemplate } from '@/templates';
import type { ColumnDefinition } from '@/templates/types';

interface ImportHistory {
  id: string;
  keywords: string[];
  imported_count: number;
  skipped_count: number;
  errors_count: number;
  status: string;
  created_at: string;
  completed_at: string | null;
}

interface CategoryImportProps {
  googleApiEnabled: boolean;
  importHistory: ImportHistory[];
}

export default function CategoryImport({ googleApiEnabled, importHistory }: CategoryImportProps) {
  const [keywords, setKeywords] = useState<string[]>(['']);
  const [maxDepth, setMaxDepth] = useState(3);
  const [autoAssignProducts, setAutoAssignProducts] = useState(false);
  const [preview, setPreview] = useState<{
    categories: Array<{
      name: string;
      google_id: string;
      parent: string | null;
      level: number;
    }>;
    total: number;
    estimatedDuration: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const addKeywordField = () => {
    setKeywords([...keywords, '']);
  };

  const removeKeywordField = (index: number) => {
    if (keywords.length > 1) {
      setKeywords(keywords.filter((_, i) => i !== index));
    }
  };

  const updateKeyword = (index: number, value: string) => {
    const newKeywords = [...keywords];
    newKeywords[index] = value;
    setKeywords(newKeywords);
  };

  const generatePreview = async () => {
    const validKeywords = keywords.filter(k => k.trim().length > 0);
    if (validKeywords.length === 0) {
      alert('Please enter at least one keyword.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(route('shop.categories.import-preview'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
        },
        body: JSON.stringify({
          keywords: validKeywords,
          max_depth: maxDepth
        })
      });

      const data = await response.json();
      if (response.ok) {
        setPreview(data);
      } else {
        alert('Preview failed: ' + data.message);
      }
    } catch (error) {
      alert('Preview failed: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const startImport = () => {
    const validKeywords = keywords.filter(k => k.trim().length > 0);
    if (validKeywords.length === 0) {
      alert('Please enter at least one keyword.');
      return;
    }

    setIsImporting(true);
    router.post(route('shop.categories.import-google'), {
      keywords: validKeywords,
      max_depth: maxDepth,
      auto_assign_products: autoAssignProducts
    }, {
      onSuccess: () => {
        setPreview(null);
        setKeywords(['']);
      },
      onFinish: () => {
        setIsImporting(false);
      }
    });
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      pending: 'yellow',
      running: 'blue',
      completed: 'green',
      failed: 'red'
    };
    return <Badge color={colors[status] || 'gray'}>{status}</Badge>;
  };

  return (
    <ShopLayout>
      <Head title="Import Categories" />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <Heading level={1}>Import Categories</Heading>
                  <Text className="mt-1">Import product categories from Google Taxonomy</Text>
                </div>
                <Button color="zinc" outline href={route('shop.categories.index')}>
                  View Categories
                </Button>
              </div>
            </div>
          </div>

          {/* Import Form */}
          <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <Heading level={2} className="mb-4">Google Taxonomy Import</Heading>
              
              {!googleApiEnabled ? (
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg mb-6">
                  <Text className="text-red-800 dark:text-red-300">
                    Google Taxonomy API is not configured. Please set up the API key in your environment configuration.
                  </Text>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Keywords */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Search Keywords</label>
                    <Text className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
                      Enter keywords to find relevant categories from Google's product taxonomy.
                    </Text>
                    {keywords.map((keyword, index) => (
                      <div key={index} className="flex items-center space-x-2 mb-2">
                        <Input
                          value={keyword}
                          onChange={(e) => updateKeyword(index, e.target.value)}
                          placeholder="e.g., clothing, electronics, home goods"
                          className="flex-1"
                        />
                        {keywords.length > 1 && (
                          <Button 
                            size="sm" 
                            color="red" 
                            outline 
                            onClick={() => removeKeywordField(index)}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button size="sm" color="zinc" outline onClick={addKeywordField}>
                      Add Keyword
                    </Button>
                  </div>

                  {/* Settings */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium mb-2">Max Hierarchy Depth</label>
                      <Input
                        type="number"
                        value={maxDepth}
                        onChange={(e) => setMaxDepth(parseInt(e.target.value))}
                        min="1"
                        max="5"
                      />
                      <Text className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                        How many levels deep to import (1-5)
                      </Text>
                    </div>
                    <div className="flex items-center">
                      <Checkbox
                        checked={autoAssignProducts}
                        onChange={setAutoAssignProducts}
                      />
                      <div className="ml-3">
                        <Text className="font-medium">Auto-assign Products</Text>
                        <Text className="text-sm text-zinc-600 dark:text-zinc-400">
                          Automatically assign existing products to imported categories
                        </Text>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-3">
                    <Button 
                      color="blue" 
                      outline 
                      onClick={generatePreview}
                      disabled={isLoading}
                    >
                      {isLoading ? 'Generating Preview...' : 'Preview Import'}
                    </Button>
                    {preview && (
                      <Button 
                        color="green" 
                        onClick={startImport}
                        disabled={isImporting}
                      >
                        {isImporting ? 'Importing...' : `Import ${preview.total} Categories`}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Preview */}
          {preview && (
            <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex justify-between items-center mb-4">
                  <Heading level={2}>Import Preview</Heading>
                  <Badge color="blue">{preview.total} categories</Badge>
                </div>
                
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-4">
                  <Text className="font-medium text-blue-800 dark:text-blue-300">
                    Estimated import time: {Math.ceil(preview.estimatedDuration / 60)} minutes
                  </Text>
                  <Text className="text-sm text-blue-600 dark:text-blue-400">
                    This will import {preview.total} categories with up to {maxDepth} levels of hierarchy.
                  </Text>
                </div>

                <div className="max-h-64 overflow-y-auto">
                  <TableTemplate
                    title=""
                    data={preview.categories.slice(0, 20)}
                    columns={[
                      {
                        key: 'name',
                        label: 'Category Name',
                        render: (value, row) => (
                          <Text 
                            className="font-medium" 
                            style={{ paddingLeft: `${row.level * 16}px` }}
                          >
                            {value}
                          </Text>
                        )
                      },
                      {
                        key: 'level',
                        label: 'Level',
                        render: (value) => (
                          <Badge color="zinc">{value}</Badge>
                        )
                      },
                      {
                        key: 'parent',
                        label: 'Parent',
                        render: (value) => (
                          <Text className="text-sm text-zinc-500">
                            {value || 'Root'}
                          </Text>
                        )
                      },
                      {
                        key: 'google_id',
                        label: 'Google ID',
                        render: (value) => (
                          <code className="text-xs bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
                            {value}
                          </code>
                        )
                      }
                    ]}
                  />
                  {preview.categories.length > 20 && (
                    <Text className="text-center py-2 text-zinc-500">
                      ... and {preview.categories.length - 20} more categories
                    </Text>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Import History */}
          <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <Heading level={2} className="mb-4">Recent Imports</Heading>
              
              {importHistory.length === 0 ? (
                <Text className="text-zinc-500">No import history available.</Text>
              ) : (
                <TableTemplate
                  title=""
                  data={importHistory}
                  columns={[
                    {
                      key: 'keywords',
                      label: 'Keywords',
                      render: (value) => (
                        <div className="flex flex-wrap gap-1">
                          {value.map((keyword: string, idx: number) => (
                            <Badge key={idx} color="zinc" className="text-xs">
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      )
                    },
                    {
                      key: 'status',
                      label: 'Status',
                      render: (value) => getStatusBadge(value)
                    },
                    {
                      key: 'results',
                      label: 'Results',
                      render: (_, row) => (
                        <div className="text-sm">
                          <Text className="text-green-600">✓ {row.imported_count} imported</Text>
                          <Text className="text-yellow-600">↷ {row.skipped_count} skipped</Text>
                          {row.errors_count > 0 && (
                            <Text className="text-red-600">✗ {row.errors_count} errors</Text>
                          )}
                        </div>
                      )
                    },
                    {
                      key: 'created_at',
                      label: 'Started',
                      render: (value) => (
                        <Text className="text-sm">
                          {new Date(value).toLocaleString()}
                        </Text>
                      )
                    },
                    {
                      key: 'completed_at',
                      label: 'Completed',
                      render: (value) => (
                        <Text className="text-sm">
                          {value 
                            ? new Date(value).toLocaleString()
                            : 'In progress...'}
                        </Text>
                      )
                    }
                  ]}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </ShopLayout>
  );
}