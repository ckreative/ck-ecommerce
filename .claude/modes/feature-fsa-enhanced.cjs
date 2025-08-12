#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

class EnhancedFeatureFSA {
  constructor(feature, mode) {
    this.feature = feature;
    this.mode = mode;
    this.stackProfile = this.loadProfile('stack.yaml');
    this.projectProfile = this.loadProfile('project.yaml');
    this.outputs = {
      files: [],
      commands: [],
      tests: [],
      errors: [],
      warnings: []
    };
  }

  loadProfile(filename) {
    const profilePath = path.join(__dirname, '..', 'profiles', filename);
    return yaml.load(fs.readFileSync(profilePath, 'utf8'));
  }

  async execute() {
    console.log(`\n🚀 Enhanced Feature FSA: ${this.feature} (Mode: ${this.mode})`);
    
    switch (this.mode) {
      case 'migration':
        return this.generateMigration();
      case 'model':
        return this.generateModel();
      case 'controller':
        return this.generateController();
      case 'react-component':
        return this.generateReactComponent();
      case 'full-stack':
        return this.generateFullStackFeature();
      default:
        throw new Error(`Unknown mode: ${this.mode}`);
    }
  }

  generateMigration() {
    const timestamp = new Date().toISOString()
      .replace(/[-T:]/g, '')
      .slice(0, 14)
      .replace(/(\d{4})(\d{2})(\d{2})(\d{6})/, '$1_$2_$3_$4');
    
    const tableName = this.pluralize(this.feature.toLowerCase());
    const migrationName = `${timestamp}_create_${tableName}_table.php`;
    const migrationPath = `database/migrations/${migrationName}`;
    
    const content = `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;
use Illuminate\\Support\\Facades\\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('${tableName}', function (Blueprint $table) {
            // Always use UUIDs for primary keys
            $table->uuid('id')->primary()->default(DB::raw('gen_random_uuid()'));
            
            // Multi-tenant structure
            $table->uuid('organization_id')->index();
            $table->uuid('shop_id')->index();
            
            // Core fields
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            
            // Status and metadata
            $table->enum('status', ['active', 'inactive', 'draft'])->default('active');
            $table->json('metadata')->nullable();
            $table->boolean('is_archived')->default(false);
            
            // Timestamps
            $table->timestamps();
            $table->softDeletes();
            
            // Composite indexes for performance
            $table->index(['organization_id', 'shop_id']);
            $table->index(['shop_id', 'status']);
            $table->index(['organization_id', 'is_archived']);
            
            // Foreign keys with cascade
            $table->foreign('organization_id')
                  ->references('id')
                  ->on('organizations')
                  ->onDelete('cascade');
                  
            $table->foreign('shop_id')
                  ->references('id')
                  ->on('shops')
                  ->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('${tableName}');
    }
};`;

    this.outputs.files.push({ path: migrationPath, content });
    this.outputs.commands.push(`php artisan migrate`);
    
    return this.outputs;
  }

  generateModel() {
    const modelName = this.capitalize(this.feature);
    const tableName = this.pluralize(this.feature.toLowerCase());
    const modelPath = `app/Models/${modelName}.php`;
    
    const content = `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;
use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Database\\Eloquent\\SoftDeletes;
use Illuminate\\Database\\Eloquent\\Relations\\BelongsTo;
use Illuminate\\Database\\Eloquent\\Concerns\\HasUuids;
use Illuminate\\Support\\Str;

class ${modelName} extends Model
{
    use HasFactory, SoftDeletes, HasUuids;

    /**
     * The table associated with the model.
     */
    protected $table = '${tableName}';

    /**
     * The attributes that are mass assignable.
     */
    protected $fillable = [
        'organization_id',
        'shop_id',
        'name',
        'slug',
        'description',
        'status',
        'metadata',
        'is_archived',
    ];

    /**
     * The attributes that should be cast.
     */
    protected $casts = [
        'metadata' => 'array',
        'is_archived' => 'boolean',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    /**
     * The attributes that should be hidden for serialization.
     */
    protected $hidden = [
        'deleted_at',
    ];

    /**
     * Boot the model.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->slug)) {
                $model->slug = Str::slug($model->name);
            }
        });
    }

    /**
     * Get the organization that owns the ${modelName.toLowerCase()}.
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * Get the shop that owns the ${modelName.toLowerCase()}.
     */
    public function shop(): BelongsTo
    {
        return $this->belongsTo(Shop::class);
    }

    /**
     * Scope a query to only include active ${tableName}.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active')
                     ->where('is_archived', false);
    }

    /**
     * Scope a query to only include ${tableName} for a specific shop.
     */
    public function scopeForShop($query, $shopId)
    {
        return $query->where('shop_id', $shopId);
    }
}`;

    this.outputs.files.push({ path: modelPath, content });
    
    // Generate Factory
    this.generateFactory(modelName);
    
    return this.outputs;
  }

  generateFactory(modelName) {
    const factoryPath = `database/factories/${modelName}Factory.php`;
    const tableName = this.pluralize(this.feature.toLowerCase());
    
    const content = `<?php

namespace Database\\Factories;

use App\\Models\\${modelName};
use App\\Models\\Organization;
use App\\Models\\Shop;
use Illuminate\\Database\\Eloquent\\Factories\\Factory;
use Illuminate\\Support\\Str;

class ${modelName}Factory extends Factory
{
    protected $model = ${modelName}::class;

    public function definition(): array
    {
        $name = $this->faker->unique()->words(3, true);
        
        return [
            'id' => $this->faker->uuid(),
            'organization_id' => Organization::factory(),
            'shop_id' => Shop::factory(),
            'name' => ucfirst($name),
            'slug' => Str::slug($name),
            'description' => $this->faker->paragraph(),
            'status' => $this->faker->randomElement(['active', 'inactive', 'draft']),
            'metadata' => [
                'created_by' => 'factory',
                'tags' => $this->faker->words(3),
            ],
            'is_archived' => false,
        ];
    }

    public function active(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'active',
            'is_archived' => false,
        ]);
    }

    public function archived(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_archived' => true,
        ]);
    }
}`;

    this.outputs.files.push({ path: factoryPath, content });
  }

  generateController() {
    const controllerName = `${this.capitalize(this.feature)}Controller`;
    const controllerPath = `app/Http/Controllers/${controllerName}.php`;
    const modelName = this.capitalize(this.feature);
    const viewPrefix = this.feature.toLowerCase();
    
    const content = `<?php

namespace App\\Http\\Controllers;

use App\\Http\\Requests\\Store${modelName}Request;
use App\\Http\\Requests\\Update${modelName}Request;
use App\\Http\\Resources\\${modelName}Resource;
use App\\Models\\${modelName};
use App\\Models\\Organization;
use App\\Models\\Shop;
use Illuminate\\Http\\Request;
use Inertia\\Inertia;

class ${controllerName} extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Organization $organization, Shop $shop, Request $request)
    {
        $this->authorize('viewAny', [${modelName}::class, $shop]);

        $query = ${modelName}::where('shop_id', $shop->id)
            ->with(['organization', 'shop']);

        // Apply filters
        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Handle archival status
        if ($request->boolean('include_archived')) {
            $query->withTrashed();
        } else {
            $query->where('is_archived', false);
        }

        // Paginate results
        $items = $query->latest()
            ->paginate($request->get('per_page', 15))
            ->withQueryString();

        return Inertia::render('Shop/${this.capitalize(this.feature)}/Index', [
            'organization' => $organization,
            'shop' => $shop,
            '${viewPrefix}s' => ${modelName}Resource::collection($items),
            'filters' => $request->only(['search', 'status', 'include_archived']),
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create(Organization $organization, Shop $shop)
    {
        $this->authorize('create', [${modelName}::class, $shop]);

        return Inertia::render('Shop/${this.capitalize(this.feature)}/Create', [
            'organization' => $organization,
            'shop' => $shop,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Store${modelName}Request $request, Organization $organization, Shop $shop)
    {
        $this->authorize('create', [${modelName}::class, $shop]);

        $${viewPrefix} = $shop->${viewPrefix}s()->create($request->validated());

        return redirect()
            ->route('${viewPrefix}s.show', [$organization->id, $shop->id, $${viewPrefix}->id])
            ->with('success', '${modelName} created successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(Organization $organization, Shop $shop, ${modelName} $${viewPrefix})
    {
        $this->authorize('view', [$${viewPrefix}, $shop]);

        return Inertia::render('Shop/${this.capitalize(this.feature)}/Show', [
            'organization' => $organization,
            'shop' => $shop,
            '${viewPrefix}' => new ${modelName}Resource($${viewPrefix}),
        ]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Organization $organization, Shop $shop, ${modelName} $${viewPrefix})
    {
        $this->authorize('update', [$${viewPrefix}, $shop]);

        return Inertia::render('Shop/${this.capitalize(this.feature)}/Edit', [
            'organization' => $organization,
            'shop' => $shop,
            '${viewPrefix}' => new ${modelName}Resource($${viewPrefix}),
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Update${modelName}Request $request, Organization $organization, Shop $shop, ${modelName} $${viewPrefix})
    {
        $this->authorize('update', [$${viewPrefix}, $shop]);

        $${viewPrefix}->update($request->validated());

        return redirect()
            ->route('${viewPrefix}s.show', [$organization->id, $shop->id, $${viewPrefix}->id])
            ->with('success', '${modelName} updated successfully.');
    }

    /**
     * Archive the specified resource.
     */
    public function archive(Organization $organization, Shop $shop, ${modelName} $${viewPrefix})
    {
        $this->authorize('delete', [$${viewPrefix}, $shop]);

        $${viewPrefix}->update(['is_archived' => true]);

        return back()->with('success', '${modelName} archived successfully.');
    }

    /**
     * Restore the specified resource.
     */
    public function restore(Organization $organization, Shop $shop, ${modelName} $${viewPrefix})
    {
        $this->authorize('restore', [$${viewPrefix}, $shop]);

        $${viewPrefix}->update(['is_archived' => false]);

        return back()->with('success', '${modelName} restored successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Organization $organization, Shop $shop, ${modelName} $${viewPrefix})
    {
        $this->authorize('forceDelete', [$${viewPrefix}, $shop]);

        $${viewPrefix}->delete();

        return redirect()
            ->route('${viewPrefix}s.index', [$organization->id, $shop->id])
            ->with('success', '${modelName} deleted successfully.');
    }
}`;

    this.outputs.files.push({ path: controllerPath, content });
    
    // Generate Form Requests
    this.generateFormRequests(modelName);
    
    // Generate Resource
    this.generateResource(modelName);
    
    return this.outputs;
  }

  generateFormRequests(modelName) {
    const storeRequestPath = `app/Http/Requests/Store${modelName}Request.php`;
    const updateRequestPath = `app/Http/Requests/Update${modelName}Request.php`;
    
    const storeContent = `<?php

namespace App\\Http\\Requests;

use Illuminate\\Foundation\\Http\\FormRequest;

class Store${modelName}Request extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Authorization handled in controller
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['required', 'in:active,inactive,draft'],
            'metadata' => ['nullable', 'array'],
        ];
    }
}`;

    const updateContent = `<?php

namespace App\\Http\\Requests;

use Illuminate\\Foundation\\Http\\FormRequest;

class Update${modelName}Request extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Authorization handled in controller
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['sometimes', 'required', 'in:active,inactive,draft'],
            'metadata' => ['nullable', 'array'],
        ];
    }
}`;

    this.outputs.files.push({ path: storeRequestPath, content: storeContent });
    this.outputs.files.push({ path: updateRequestPath, content: updateContent });
  }

  generateResource(modelName) {
    const resourcePath = `app/Http/Resources/${modelName}Resource.php`;
    
    const content = `<?php

namespace App\\Http\\Resources;

use Illuminate\\Http\\Request;
use Illuminate\\Http\\Resources\\Json\\JsonResource;

class ${modelName}Resource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'organization_id' => $this->organization_id,
            'shop_id' => $this->shop_id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'status' => $this->status,
            'metadata' => $this->metadata,
            'is_archived' => $this->is_archived,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            
            // Relationships (loaded conditionally)
            'organization' => $this->whenLoaded('organization'),
            'shop' => $this->whenLoaded('shop'),
        ];
    }
}`;

    this.outputs.files.push({ path: resourcePath, content });
  }

  generateReactComponent() {
    const componentName = this.capitalize(this.feature);
    const indexPath = `resources/js/Pages/Shop/${componentName}/Index.tsx`;
    
    const content = `import React from 'react';
import { Head, router } from '@inertiajs/react';
import ShopLayout from '@/Layouts/ShopLayout';
import { TableTemplate } from '@/templates';
import { Button } from '@/catalyst/button';
import { Badge } from '@/catalyst/badge';
import { routes } from '@/utils/routes';
import type { ColumnDefinition } from '@/templates/types';

interface ${componentName} {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: 'active' | 'inactive' | 'draft';
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

interface ${componentName}IndexProps {
  organization: {
    id: string;
    name: string;
  };
  shop: {
    id: string;
    name: string;
  };
  ${this.feature.toLowerCase()}s: {
    data: ${componentName}[];
    meta: {
      current_page: number;
      last_page: number;
      total: number;
    };
  };
}

export default function ${componentName}Index({ 
  organization, 
  shop, 
  ${this.feature.toLowerCase()}s 
}: ${componentName}IndexProps) {
  
  const handleArchive = (itemId: string) => {
    if (confirm('Are you sure you want to archive this item?')) {
      router.post(routes.shop.archive${componentName}(organization.id, shop.id, itemId));
    }
  };

  const handleRestore = (itemId: string) => {
    router.post(routes.shop.restore${componentName}(organization.id, shop.id, itemId));
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      active: 'green',
      inactive: 'yellow',
      draft: 'gray'
    };
    
    return <Badge color={colors[status] || 'gray'}>{status}</Badge>;
  };

  // Define columns for the table
  const columns: ColumnDefinition[] = [
    {
      key: 'name',
      label: 'Name',
      render: (value) => <span className="font-medium">{value}</span>
    },
    {
      key: 'description',
      label: 'Description',
      render: (value) => (
        <span className="text-sm text-zinc-500">{value || '-'}</span>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (value) => getStatusBadge(value)
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (value) => (
        <span className="text-sm">
          {new Date(value).toLocaleDateString()}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (_, row) => (
        <div className="flex space-x-2 justify-end">
          <Button 
            size="sm" 
            outline 
            href={routes.shop.edit${componentName}(organization.id, shop.id, row.id)}
          >
            Edit
          </Button>
          {row.is_archived ? (
            <Button 
              size="sm" 
              color="green" 
              outline
              onClick={() => handleRestore(row.id)}
            >
              Restore
            </Button>
          ) : (
            <Button 
              size="sm" 
              color="red" 
              outline
              onClick={() => handleArchive(row.id)}
            >
              Archive
            </Button>
          )}
        </div>
      )
    }
  ];

  return (
    <ShopLayout organization={organization} shop={shop}>
      <Head title="${componentName}s" />
      
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-zinc-900 shadow sm:rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <TableTemplate
              title="${componentName}s"
              description="Manage your ${this.feature.toLowerCase()}s"
              data={${this.feature.toLowerCase()}s.data.map(item => ({
                ...item,
                _rowHref: routes.shop.view${componentName}(organization.id, shop.id, item.id),
                _rowTitle: \`View \${item.name}\`
              }))}
              columns={columns}
              actions={[
                {
                  label: 'Add ${componentName}',
                  href: routes.shop.create${componentName}(organization.id, shop.id),
                  variant: 'primary'
                }
              ]}
              pagination={${this.feature.toLowerCase()}s.meta ? {
                currentPage: ${this.feature.toLowerCase()}s.meta.current_page,
                totalPages: ${this.feature.toLowerCase()}s.meta.last_page,
                total: ${this.feature.toLowerCase()}s.meta.total,
                from: ((${this.feature.toLowerCase()}s.meta.current_page - 1) * 15) + 1,
                to: Math.min(${this.feature.toLowerCase()}s.meta.current_page * 15, ${this.feature.toLowerCase()}s.meta.total),
                onPageChange: (page) => {
                  router.get(window.location.pathname, { page }, { preserveState: true });
                }
              } : undefined}
            />
          </div>
        </div>
      </div>
    </ShopLayout>
  );
}`;

    this.outputs.files.push({ path: indexPath, content });
    
    // Add route helper updates
    this.outputs.warnings.push(`Remember to add routes for ${componentName} to /resources/js/utils/routes.ts`);
    
    return this.outputs;
  }

  generateFullStackFeature() {
    // Generate everything for a complete feature
    this.generateMigration();
    this.generateModel();
    this.generateController();
    this.generateReactComponent();
    
    // Add routes
    const routesPath = 'routes/web.php';
    const routePrefix = this.feature.toLowerCase();
    
    const routeSnippet = `
// ${this.capitalize(this.feature)} Routes
Route::prefix('org/{organization}/shop/{shop}')->middleware(['auth'])->group(function () {
    Route::resource('${routePrefix}s', ${this.capitalize(this.feature)}Controller::class);
    Route::post('${routePrefix}s/{${routePrefix}}/archive', [${this.capitalize(this.feature)}Controller::class, 'archive'])
        ->name('${routePrefix}s.archive');
    Route::post('${routePrefix}s/{${routePrefix}}/restore', [${this.capitalize(this.feature)}Controller::class, 'restore'])
        ->name('${routePrefix}s.restore');
});`;

    this.outputs.warnings.push(`Add these routes to ${routesPath}:${routeSnippet}`);
    
    // Add navigation
    this.outputs.warnings.push(`Add navigation link for ${this.capitalize(this.feature)} in ShopLayout`);
    
    // Commands to run
    this.outputs.commands.push('php artisan migrate');
    this.outputs.commands.push('npm run build');
    this.outputs.commands.push('php artisan test');
    
    return this.outputs;
  }

  // Helper methods
  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  pluralize(str) {
    if (str.endsWith('y')) {
      return str.slice(0, -1) + 'ies';
    }
    if (str.endsWith('s')) {
      return str + 'es';
    }
    return str + 's';
  }
}

// CLI interface
if (require.main === module) {
  const [feature, mode] = process.argv.slice(2);
  
  if (!feature || !mode) {
    console.log('Usage: node feature-fsa-enhanced.cjs <feature> <mode>');
    console.log('Modes: migration, model, controller, react-component, full-stack');
    process.exit(1);
  }
  
  const fsa = new EnhancedFeatureFSA(feature, mode);
  fsa.execute()
    .then(outputs => {
      console.log('\n✅ Generation Complete!');
      
      if (outputs.files.length > 0) {
        console.log('\n📁 Files to create:');
        outputs.files.forEach(f => console.log(`  - ${f.path}`));
      }
      
      if (outputs.commands.length > 0) {
        console.log('\n🔧 Commands to run:');
        outputs.commands.forEach(c => console.log(`  - ${c}`));
      }
      
      if (outputs.warnings.length > 0) {
        console.log('\n⚠️  Manual steps required:');
        outputs.warnings.forEach(w => console.log(`  - ${w}`));
      }
    })
    .catch(console.error);
}

module.exports = EnhancedFeatureFSA;