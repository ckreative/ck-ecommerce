#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

class FeatureFSA {
  constructor(feature, mode) {
    this.feature = feature;
    this.mode = mode;
    this.stackProfile = this.loadProfile('stack.yaml');
    this.projectProfile = this.loadProfile('project.yaml');
    this.diffs = [];
    this.newFiles = [];
    this.commands = [];
    this.tests = [];
  }

  loadProfile(filename) {
    const profilePath = path.join(__dirname, '..', 'profiles', filename);
    return yaml.load(fs.readFileSync(profilePath, 'utf8'));
  }

  async execute() {
    console.log(`\n🚀 Feature FSA: ${this.feature} (Mode: ${this.mode})`);
    
    switch (this.mode) {
      case 'migration':
        return this.generateMigration();
      case 'model':
        return this.generateModel();
      case 'repository':
        return this.generateRepository();
      case 'service':
        return this.generateService();
      case 'controller':
        return this.generateController();
      case 'resource':
        return this.generateResource();
      case 'ui':
        return this.generateUI();
      case 'tests':
        return this.generateTests();
      case 'docs':
        return this.generateDocs();
      default:
        throw new Error(`Unknown mode: ${this.mode}`);
    }
  }

  generateMigration() {
    const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    const migrationName = `${timestamp}_create_${this.feature}_table.php`;
    const migrationPath = `database/migrations/${migrationName}`;
    
    const content = `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('${this.feature}s', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('organization_id');
            $table->string('name');
            $table->text('description')->nullable();
            $table->json('metadata')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();
            
            // Indexes
            $table->index('organization_id');
            $table->index('is_active');
            $table->index(['organization_id', 'is_active']);
            
            // Foreign keys
            $table->foreign('organization_id')
                  ->references('id')
                  ->on('organizations')
                  ->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('${this.feature}s');
    }
};`;

    this.newFiles.push({
      path: migrationPath,
      content
    });

    this.commands.push(
      'php artisan migrate --dry-run',
      'php artisan migrate'
    );

    this.tests.push({
      type: 'migration',
      command: 'php artisan migrate:rollback && php artisan migrate'
    });

    return this.output();
  }

  generateModel() {
    const modelName = this.capitalize(this.feature);
    const modelPath = `app/Models/${modelName}.php`;
    
    const content = `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Concerns\\HasUuids;
use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;
use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Database\\Eloquent\\SoftDeletes;
use Illuminate\\Database\\Eloquent\\Relations\\BelongsTo;

class ${modelName} extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $fillable = [
        'organization_id',
        'name',
        'description',
        'metadata',
        'is_active',
    ];

    protected $casts = [
        'metadata' => 'array',
        'is_active' => 'boolean',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
    ];

    protected $attributes = [
        'is_active' => true,
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeForOrganization($query, $organizationId)
    {
        return $query->where('organization_id', $organizationId);
    }
}`;

    this.newFiles.push({
      path: modelPath,
      content
    });

    // Generate Factory
    const factoryPath = `database/factories/${modelName}Factory.php`;
    const factoryContent = `<?php

namespace Database\\Factories;

use App\\Models\\${modelName};
use App\\Models\\Organization;
use Illuminate\\Database\\Eloquent\\Factories\\Factory;

class ${modelName}Factory extends Factory
{
    protected $model = ${modelName}::class;

    public function definition(): array
    {
        return [
            'organization_id' => Organization::factory(),
            'name' => $this->faker->company(),
            'description' => $this->faker->paragraph(),
            'metadata' => [
                'created_by' => $this->faker->email(),
                'source' => $this->faker->randomElement(['api', 'import', 'manual']),
            ],
            'is_active' => $this->faker->boolean(90),
        ];
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_active' => false,
        ]);
    }
}`;

    this.newFiles.push({
      path: factoryPath,
      content: factoryContent
    });

    this.tests.push({
      type: 'unit',
      command: `php artisan test tests/Unit/Models/${modelName}Test.php`
    });

    return this.output();
  }

  generateRepository() {
    const modelName = this.capitalize(this.feature);
    const repoPath = `app/Repositories/${modelName}Repository.php`;
    const interfacePath = `app/Repositories/Contracts/${modelName}RepositoryInterface.php`;
    
    // Interface
    const interfaceContent = `<?php

namespace App\\Repositories\\Contracts;

use App\\Models\\${modelName};
use Illuminate\\Pagination\\LengthAwarePaginator;
use Illuminate\\Support\\Collection;

interface ${modelName}RepositoryInterface
{
    public function findById(string $id): ?${modelName};
    
    public function findByOrganization(string $organizationId, array $filters = []): Collection;
    
    public function paginateByOrganization(string $organizationId, int $perPage = 15, array $filters = []): LengthAwarePaginator;
    
    public function create(array $data): ${modelName};
    
    public function update(${modelName} $model, array $data): ${modelName};
    
    public function delete(${modelName} $model): bool;
    
    public function restore(${modelName} $model): bool;
}`;

    // Implementation
    const repoContent = `<?php

namespace App\\Repositories;

use App\\Models\\${modelName};
use App\\Repositories\\Contracts\\${modelName}RepositoryInterface;
use Illuminate\\Pagination\\LengthAwarePaginator;
use Illuminate\\Support\\Collection;
use Illuminate\\Support\\Facades\\Cache;

class ${modelName}Repository implements ${modelName}RepositoryInterface
{
    protected string $cachePrefix = '${this.feature}';
    protected int $cacheTtl = 3600;

    public function findById(string $id): ?${modelName}
    {
        return Cache::remember(
            "{$this->cachePrefix}:{$id}",
            $this->cacheTtl,
            fn() => ${modelName}::find($id)
        );
    }

    public function findByOrganization(string $organizationId, array $filters = []): Collection
    {
        $query = ${modelName}::forOrganization($organizationId);
        
        if (!empty($filters['active'])) {
            $query->active();
        }
        
        if (!empty($filters['search'])) {
            $query->where('name', 'like', "%{$filters['search']}%");
        }
        
        return $query->get();
    }

    public function paginateByOrganization(string $organizationId, int $perPage = 15, array $filters = []): LengthAwarePaginator
    {
        $query = ${modelName}::forOrganization($organizationId);
        
        if (!empty($filters['active'])) {
            $query->active();
        }
        
        if (!empty($filters['search'])) {
            $query->where('name', 'like', "%{$filters['search']}%");
        }
        
        if (!empty($filters['sort'])) {
            $direction = $filters['direction'] ?? 'asc';
            $query->orderBy($filters['sort'], $direction);
        } else {
            $query->latest();
        }
        
        return $query->paginate($perPage);
    }

    public function create(array $data): ${modelName}
    {
        $model = ${modelName}::create($data);
        $this->clearCache($model);
        return $model;
    }

    public function update(${modelName} $model, array $data): ${modelName}
    {
        $model->update($data);
        $this->clearCache($model);
        return $model->fresh();
    }

    public function delete(${modelName} $model): bool
    {
        $result = $model->delete();
        $this->clearCache($model);
        return $result;
    }

    public function restore(${modelName} $model): bool
    {
        $result = $model->restore();
        $this->clearCache($model);
        return $result;
    }

    protected function clearCache(${modelName} $model): void
    {
        Cache::forget("{$this->cachePrefix}:{$model->id}");
        Cache::tags(["{$this->cachePrefix}:organization:{$model->organization_id}"])->flush();
    }
}`;

    this.newFiles.push(
      { path: interfacePath, content: interfaceContent },
      { path: repoPath, content: repoContent }
    );

    // Add service provider binding
    this.diffs.push({
      file: 'app/Providers/AppServiceProvider.php',
      diff: `@@ -10,6 +10,8 @@ use Illuminate\\Support\\ServiceProvider;
 
 class AppServiceProvider extends ServiceProvider
 {
+    use App\\Repositories\\Contracts\\${modelName}RepositoryInterface;
+    use App\\Repositories\\${modelName}Repository;
+    
     /**
      * Register any application services.
      */
@@ -20,6 +22,10 @@ class AppServiceProvider extends ServiceProvider
             return new \\App\\Services\\TenantService();
         });
+        
+        $this->app->bind(
+            ${modelName}RepositoryInterface::class,
+            ${modelName}Repository::class
+        );
     }`
    });

    this.tests.push({
      type: 'unit',
      command: `php artisan test tests/Unit/Repositories/${modelName}RepositoryTest.php`
    });

    return this.output();
  }

  generateService() {
    const modelName = this.capitalize(this.feature);
    const servicePath = `app/Services/${modelName}Service.php`;
    
    const content = `<?php

namespace App\\Services;

use App\\Models\\${modelName};
use App\\Repositories\\Contracts\\${modelName}RepositoryInterface;
use Illuminate\\Pagination\\LengthAwarePaginator;
use Illuminate\\Support\\Collection;
use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Log;

class ${modelName}Service
{
    public function __construct(
        protected ${modelName}RepositoryInterface $repository
    ) {}

    public function list(string $organizationId, array $filters = []): LengthAwarePaginator
    {
        return $this->repository->paginateByOrganization(
            $organizationId,
            $filters['per_page'] ?? 15,
            $filters
        );
    }

    public function find(string $id): ?${modelName}
    {
        return $this->repository->findById($id);
    }

    public function create(array $data): ${modelName}
    {
        return DB::transaction(function () use ($data) {
            // Business logic validations
            $this->validateBusinessRules($data);
            
            // Create the model
            $model = $this->repository->create($data);
            
            // Fire events
            event(new ${modelName}Created($model));
            
            // Log activity
            activity()
                ->performedOn($model)
                ->withProperties($data)
                ->log('created');
            
            return $model;
        });
    }

    public function update(${modelName} $model, array $data): ${modelName}
    {
        return DB::transaction(function () use ($model, $data) {
            // Business logic validations
            $this->validateBusinessRules($data, $model);
            
            // Store old data for comparison
            $oldData = $model->toArray();
            
            // Update the model
            $model = $this->repository->update($model, $data);
            
            // Fire events
            event(new ${modelName}Updated($model, $oldData));
            
            // Log activity
            activity()
                ->performedOn($model)
                ->withProperties(['old' => $oldData, 'new' => $data])
                ->log('updated');
            
            return $model;
        });
    }

    public function delete(${modelName} $model): bool
    {
        return DB::transaction(function () use ($model) {
            // Check if can be deleted
            $this->canDelete($model);
            
            // Delete the model
            $result = $this->repository->delete($model);
            
            // Fire events
            event(new ${modelName}Deleted($model));
            
            // Log activity
            activity()
                ->performedOn($model)
                ->log('deleted');
            
            return $result;
        });
    }

    public function restore(${modelName} $model): bool
    {
        return DB::transaction(function () use ($model) {
            // Restore the model
            $result = $this->repository->restore($model);
            
            // Fire events
            event(new ${modelName}Restored($model));
            
            // Log activity
            activity()
                ->performedOn($model)
                ->log('restored');
            
            return $result;
        });
    }

    protected function validateBusinessRules(array $data, ?${modelName} $model = null): void
    {
        // Add custom business validations here
        // Example: Check for duplicate names within organization
        if (!$model || $model->name !== $data['name']) {
            $exists = ${modelName}::where('organization_id', $data['organization_id'])
                ->where('name', $data['name'])
                ->when($model, fn($q) => $q->where('id', '!=', $model->id))
                ->exists();
            
            if ($exists) {
                throw new \\Exception('A ${this.feature} with this name already exists in the organization.');
            }
        }
    }

    protected function canDelete(${modelName} $model): void
    {
        // Add deletion checks here
        // Example: Check for related records
        if ($model->relatedRecords()->exists()) {
            throw new \\Exception('Cannot delete ${this.feature} with existing related records.');
        }
    }
}`;

    this.newFiles.push({
      path: servicePath,
      content
    });

    this.tests.push({
      type: 'unit',
      command: `php artisan test tests/Unit/Services/${modelName}ServiceTest.php`
    });

    return this.output();
  }

  generateController() {
    const modelName = this.capitalize(this.feature);
    const controllerPath = `app/Http/Controllers/Organization/${modelName}Controller.php`;
    const requestPath = `app/Http/Requests/Organization/${modelName}Request.php`;
    
    // Controller
    const controllerContent = `<?php

namespace App\\Http\\Controllers\\Organization;

use App\\Http\\Controllers\\Controller;
use App\\Http\\Requests\\Organization\\${modelName}Request;
use App\\Http\\Resources\\${modelName}Resource;
use App\\Models\\${modelName};
use App\\Services\\${modelName}Service;
use Illuminate\\Http\\Request;
use Inertia\\Inertia;

class ${modelName}Controller extends Controller
{
    public function __construct(
        protected ${modelName}Service $service
    ) {}

    public function index(Request $request)
    {
        $this->authorize('viewAny', ${modelName}::class);
        
        $filters = $request->only(['search', 'active', 'sort', 'direction', 'per_page']);
        $items = $this->service->list(
            $request->user()->organization_id,
            $filters
        );
        
        if ($request->wantsJson()) {
            return ${modelName}Resource::collection($items);
        }
        
        return Inertia::render('Organization/${modelName}/Index', [
            'items' => ${modelName}Resource::collection($items),
            'filters' => $filters,
        ]);
    }

    public function show(${modelName} $${this.feature})
    {
        $this->authorize('view', $${this.feature});
        
        if (request()->wantsJson()) {
            return new ${modelName}Resource($${this.feature});
        }
        
        return Inertia::render('Organization/${modelName}/Show', [
            '${this.feature}' => new ${modelName}Resource($${this.feature}),
        ]);
    }

    public function create()
    {
        $this->authorize('create', ${modelName}::class);
        
        return Inertia::render('Organization/${modelName}/Create');
    }

    public function store(${modelName}Request $request)
    {
        $this->authorize('create', ${modelName}::class);
        
        $data = $request->validated();
        $data['organization_id'] = $request->user()->organization_id;
        
        $${this.feature} = $this->service->create($data);
        
        if ($request->wantsJson()) {
            return new ${modelName}Resource($${this.feature});
        }
        
        return redirect()
            ->route('organization.${this.feature}s.show', $${this.feature})
            ->with('success', '${modelName} created successfully.');
    }

    public function edit(${modelName} $${this.feature})
    {
        $this->authorize('update', $${this.feature});
        
        return Inertia::render('Organization/${modelName}/Edit', [
            '${this.feature}' => new ${modelName}Resource($${this.feature}),
        ]);
    }

    public function update(${modelName}Request $request, ${modelName} $${this.feature})
    {
        $this->authorize('update', $${this.feature});
        
        $${this.feature} = $this->service->update($${this.feature}, $request->validated());
        
        if ($request->wantsJson()) {
            return new ${modelName}Resource($${this.feature});
        }
        
        return redirect()
            ->route('organization.${this.feature}s.show', $${this.feature})
            ->with('success', '${modelName} updated successfully.');
    }

    public function destroy(${modelName} $${this.feature})
    {
        $this->authorize('delete', $${this.feature});
        
        $this->service->delete($${this.feature});
        
        if (request()->wantsJson()) {
            return response()->noContent();
        }
        
        return redirect()
            ->route('organization.${this.feature}s.index')
            ->with('success', '${modelName} deleted successfully.');
    }
}`;

    // Form Request
    const requestContent = `<?php

namespace App\\Http\\Requests\\Organization;

use Illuminate\\Foundation\\Http\\FormRequest;
use Illuminate\\Validation\\Rule;

class ${modelName}Request extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Authorization handled in controller
    }

    public function rules(): array
    {
        $${this.feature} = $this->route('${this.feature}');
        
        return [
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('${this.feature}s')
                    ->where('organization_id', $this->user()->organization_id)
                    ->ignore($${this.feature}?->id),
            ],
            'description' => ['nullable', 'string', 'max:1000'],
            'metadata' => ['nullable', 'array'],
            'is_active' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'The name field is required.',
            'name.unique' => 'A ${this.feature} with this name already exists.',
            'name.max' => 'The name may not be greater than 255 characters.',
            'description.max' => 'The description may not be greater than 1000 characters.',
        ];
    }
}`;

    // Policy
    const policyPath = `app/Policies/${modelName}Policy.php`;
    const policyContent = `<?php

namespace App\\Policies;

use App\\Models\\${modelName};
use App\\Models\\User;

class ${modelName}Policy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole(['admin', 'shop_admin']);
    }

    public function view(User $user, ${modelName} $${this.feature}): bool
    {
        return $user->organization_id === $${this.feature}->organization_id
            && $user->hasRole(['admin', 'shop_admin']);
    }

    public function create(User $user): bool
    {
        return $user->hasRole('admin');
    }

    public function update(User $user, ${modelName} $${this.feature}): bool
    {
        return $user->organization_id === $${this.feature}->organization_id
            && $user->hasRole('admin');
    }

    public function delete(User $user, ${modelName} $${this.feature}): bool
    {
        return $user->organization_id === $${this.feature}->organization_id
            && $user->hasRole('admin');
    }

    public function restore(User $user, ${modelName} $${this.feature}): bool
    {
        return $user->organization_id === $${this.feature}->organization_id
            && $user->hasRole('admin');
    }
}`;

    // Routes
    this.diffs.push({
      file: 'routes/organization.php',
      diff: `@@ -10,6 +10,9 @@ Route::prefix('org/{organization}')->middleware(['auth', 'tenant.scope'])->grou
     Route::get('/dashboard', [DashboardController::class, 'index'])->name('organization.dashboard');
     Route::get('/settings', [SettingsController::class, 'index'])->name('organization.settings');
     
+    // ${modelName} Management
+    Route::resource('${this.feature}s', ${modelName}Controller::class)->names('organization.${this.feature}s');
+    
     // Shop Management
     Route::resource('shops', ShopController::class)->names('organization.shops');
 });`
    });

    this.newFiles.push(
      { path: controllerPath, content: controllerContent },
      { path: requestPath, content: requestContent },
      { path: policyPath, content: policyContent }
    );

    this.commands.push('php artisan route:list --compact');

    this.tests.push({
      type: 'feature',
      command: `php artisan test tests/Feature/Organization/${modelName}ControllerTest.php`
    });

    return this.output();
  }

  generateResource() {
    const modelName = this.capitalize(this.feature);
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
            'name' => $this->name,
            'description' => $this->description,
            'metadata' => $this->metadata,
            'is_active' => $this->is_active,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            
            // Relationships
            'organization' => new OrganizationResource($this->whenLoaded('organization')),
            
            // Computed fields
            'display_name' => $this->name,
            'status' => $this->is_active ? 'active' : 'inactive',
            
            // Permissions
            'can' => [
                'update' => $request->user()?->can('update', $this->resource),
                'delete' => $request->user()?->can('delete', $this->resource),
            ],
        ];
    }
}`;

    this.newFiles.push({
      path: resourcePath,
      content
    });

    this.tests.push({
      type: 'unit',
      command: `php artisan test tests/Unit/Resources/${modelName}ResourceTest.php`
    });

    return this.output();
  }

  generateUI() {
    const modelName = this.capitalize(this.feature);
    
    // Index Page
    const indexPath = `resources/js/Pages/Organization/${modelName}/Index.tsx`;
    const indexContent = `import { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { Button } from '@/catalyst/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/catalyst/table';
import { Input } from '@/catalyst/input';
import { Badge } from '@/catalyst/badge';
import { Select } from '@/catalyst/select';
import OrganizationLayout from '@/Layouts/OrganizationLayout';
import { PlusIcon, MagnifyingGlassIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

interface ${modelName} {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  can: {
    update: boolean;
    delete: boolean;
  };
}

interface Props {
  items: {
    data: ${modelName}[];
    links: any;
    meta: any;
  };
  filters: {
    search?: string;
    active?: string;
    sort?: string;
    direction?: string;
  };
}

export default function ${modelName}Index({ items, filters }: Props) {
  const [search, setSearch] = useState(filters.search || '');
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.get(route('organization.${this.feature}s.index'), { search }, { preserveState: true });
  };
  
  const handleSort = (column: string) => {
    const direction = filters.sort === column && filters.direction === 'asc' ? 'desc' : 'asc';
    router.get(route('organization.${this.feature}s.index'), { ...filters, sort: column, direction }, { preserveState: true });
  };
  
  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this ${this.feature}?')) {
      router.delete(route('organization.${this.feature}s.destroy', id));
    }
  };
  
  return (
    <OrganizationLayout title="${modelName}s">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-zinc-100">${modelName}s</h1>
          <Button onClick={() => router.visit(route('organization.${this.feature}s.create'))}>
            <PlusIcon className="h-4 w-4 mr-2" />
            Add ${modelName}
          </Button>
        </div>
        
        <div className="flex items-center gap-4">
          <form onSubmit={handleSearch} className="flex-1 max-w-md">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                type="search"
                placeholder="Search ${this.feature}s..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </form>
          
          <Select
            value={filters.active || 'all'}
            onChange={(e) => router.get(route('organization.${this.feature}s.index'), { ...filters, active: e.target.value }, { preserveState: true })}
          >
            <option value="all">All Status</option>
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </Select>
        </div>
        
        <div className="bg-zinc-900 rounded-lg overflow-hidden">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeader>
                  <button onClick={() => handleSort('name')} className="font-semibold">
                    Name
                  </button>
                </TableHeader>
                <TableHeader>Description</TableHeader>
                <TableHeader>Status</TableHeader>
                <TableHeader>Created</TableHeader>
                <TableHeader>Actions</TableHeader>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.data.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="text-zinc-400">{item.description || '-'}</TableCell>
                  <TableCell>
                    <Badge variant={item.is_active ? 'success' : 'secondary'}>
                      {item.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-zinc-400">
                    {new Date(item.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {item.can.update && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => router.visit(route('organization.${this.feature}s.edit', item.id))}
                        >
                          <PencilIcon className="h-4 w-4" />
                        </Button>
                      )}
                      {item.can.delete && (
                        <Button
                          size="sm"
                          variant="ghost"
                          color="red"
                          onClick={() => handleDelete(item.id)}
                        >
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        
        {/* Pagination would go here */}
      </div>
    </OrganizationLayout>
  );
}`;

    // Create/Edit Form Component
    const formPath = `resources/js/Pages/Organization/${modelName}/Form.tsx`;
    const formContent = `import { useForm } from '@inertiajs/react';
import { Button } from '@/catalyst/button';
import { Field, Label } from '@/catalyst/field';
import { Input } from '@/catalyst/input';
import { Textarea } from '@/catalyst/textarea';
import { Switch } from '@/catalyst/switch';
import { Text } from '@/catalyst/text';

interface ${modelName}Data {
  name: string;
  description: string;
  is_active: boolean;
}

interface Props {
  ${this.feature}?: {
    id: string;
    name: string;
    description: string | null;
    is_active: boolean;
  };
  onSubmit: (data: ${modelName}Data) => void;
}

export default function ${modelName}Form({ ${this.feature}, onSubmit }: Props) {
  const { data, setData, errors, processing } = useForm<${modelName}Data>({
    name: ${this.feature}?.name || '',
    description: ${this.feature}?.description || '',
    is_active: ${this.feature}?.is_active ?? true,
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(data);
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Field>
        <Label>Name</Label>
        <Input
          value={data.name}
          onChange={(e) => setData('name', e.target.value)}
          error={errors.name}
          required
        />
        {errors.name && <Text color="red">{errors.name}</Text>}
      </Field>
      
      <Field>
        <Label>Description</Label>
        <Textarea
          value={data.description}
          onChange={(e) => setData('description', e.target.value)}
          rows={4}
        />
        {errors.description && <Text color="red">{errors.description}</Text>}
      </Field>
      
      <Field>
        <div className="flex items-center justify-between">
          <Label>Active</Label>
          <Switch
            checked={data.is_active}
            onChange={(checked) => setData('is_active', checked)}
          />
        </div>
      </Field>
      
      <div className="flex gap-3">
        <Button type="submit" disabled={processing}>
          {${this.feature} ? 'Update' : 'Create'} ${modelName}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => window.history.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}`;

    // Schema
    const schemaPath = `resources/js/schemas/${this.feature}.ts`;
    const schemaContent = `import { z } from 'zod';

export const ${this.feature}Schema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().max(1000).optional(),
  is_active: z.boolean().default(true),
  metadata: z.record(z.any()).optional(),
});

export type ${modelName}FormData = z.infer<typeof ${this.feature}Schema>;

export const validate${modelName} = (data: unknown) => {
  return ${this.feature}Schema.safeParse(data);
};`;

    this.newFiles.push(
      { path: indexPath, content: indexContent },
      { path: formPath, content: formContent },
      { path: schemaPath, content: schemaContent }
    );

    this.commands.push('npm run build');

    this.tests.push({
      type: 'component',
      command: `npm test -- ${modelName}`
    });

    return this.output();
  }

  generateTests() {
    const modelName = this.capitalize(this.feature);
    
    // Unit Test
    const unitTestPath = `tests/Unit/Models/${modelName}Test.php`;
    const unitTestContent = `<?php

namespace Tests\\Unit\\Models;

use Tests\\TestCase;
use App\\Models\\${modelName};
use App\\Models\\Organization;
use Illuminate\\Foundation\\Testing\\RefreshDatabase;

class ${modelName}Test extends TestCase
{
    use RefreshDatabase;

    public function test_can_create_${this.feature}()
    {
        $organization = Organization::factory()->create();
        $${this.feature} = ${modelName}::factory()->create([
            'organization_id' => $organization->id,
        ]);

        $this->assertDatabaseHas('${this.feature}s', [
            'id' => $${this.feature}->id,
            'organization_id' => $organization->id,
        ]);
    }

    public function test_belongs_to_organization()
    {
        $${this.feature} = ${modelName}::factory()->create();
        
        $this->assertInstanceOf(Organization::class, $${this.feature}->organization);
    }

    public function test_scope_active()
    {
        ${modelName}::factory()->count(3)->create(['is_active' => true]);
        ${modelName}::factory()->count(2)->create(['is_active' => false]);
        
        $this->assertEquals(3, ${modelName}::active()->count());
    }

    public function test_scope_for_organization()
    {
        $org1 = Organization::factory()->create();
        $org2 = Organization::factory()->create();
        
        ${modelName}::factory()->count(3)->create(['organization_id' => $org1->id]);
        ${modelName}::factory()->count(2)->create(['organization_id' => $org2->id]);
        
        $this->assertEquals(3, ${modelName}::forOrganization($org1->id)->count());
        $this->assertEquals(2, ${modelName}::forOrganization($org2->id)->count());
    }

    public function test_soft_deletes()
    {
        $${this.feature} = ${modelName}::factory()->create();
        $${this.feature}->delete();
        
        $this->assertSoftDeleted($${this.feature});
        $this->assertNotNull($${this.feature}->deleted_at);
    }

    public function test_uses_uuids()
    {
        $${this.feature} = ${modelName}::factory()->create();
        
        $this->assertMatchesRegularExpression(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i',
            $${this.feature}->id
        );
    }
}`;

    // Feature Test
    const featureTestPath = `tests/Feature/Organization/${modelName}ControllerTest.php`;
    const featureTestContent = `<?php

namespace Tests\\Feature\\Organization;

use Tests\\TestCase;
use App\\Models\\User;
use App\\Models\\Organization;
use App\\Models\\${modelName};
use Illuminate\\Foundation\\Testing\\RefreshDatabase;

class ${modelName}ControllerTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected Organization $organization;

    protected function setUp(): void
    {
        parent::setUp();
        
        $this->organization = Organization::factory()->create();
        $this->admin = User::factory()->create([
            'organization_id' => $this->organization->id,
            'role' => 'admin',
        ]);
    }

    public function test_can_list_${this.feature}s()
    {
        ${modelName}::factory()->count(5)->create([
            'organization_id' => $this->organization->id,
        ]);
        
        $response = $this->actingAs($this->admin)
            ->get(route('organization.${this.feature}s.index', $this->organization));
        
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Organization/${modelName}/Index')
            ->has('items.data', 5)
        );
    }

    public function test_can_create_${this.feature}()
    {
        $data = [
            'name' => 'Test ${modelName}',
            'description' => 'Test description',
            'is_active' => true,
        ];
        
        $response = $this->actingAs($this->admin)
            ->post(route('organization.${this.feature}s.store', $this->organization), $data);
        
        $response->assertRedirect();
        $this->assertDatabaseHas('${this.feature}s', [
            'name' => 'Test ${modelName}',
            'organization_id' => $this->organization->id,
        ]);
    }

    public function test_can_update_${this.feature}()
    {
        $${this.feature} = ${modelName}::factory()->create([
            'organization_id' => $this->organization->id,
        ]);
        
        $data = [
            'name' => 'Updated Name',
            'description' => 'Updated description',
            'is_active' => false,
        ];
        
        $response = $this->actingAs($this->admin)
            ->put(route('organization.${this.feature}s.update', [$this->organization, $${this.feature}]), $data);
        
        $response->assertRedirect();
        $this->assertDatabaseHas('${this.feature}s', [
            'id' => $${this.feature}->id,
            'name' => 'Updated Name',
        ]);
    }

    public function test_can_delete_${this.feature}()
    {
        $${this.feature} = ${modelName}::factory()->create([
            'organization_id' => $this->organization->id,
        ]);
        
        $response = $this->actingAs($this->admin)
            ->delete(route('organization.${this.feature}s.destroy', [$this->organization, $${this.feature}]));
        
        $response->assertRedirect();
        $this->assertSoftDeleted($${this.feature});
    }

    public function test_cannot_access_other_organization_${this.feature}s()
    {
        $otherOrg = Organization::factory()->create();
        $${this.feature} = ${modelName}::factory()->create([
            'organization_id' => $otherOrg->id,
        ]);
        
        $response = $this->actingAs($this->admin)
            ->get(route('organization.${this.feature}s.show', [$this->organization, $${this.feature}]));
        
        $response->assertForbidden();
    }

    public function test_validates_required_fields()
    {
        $response = $this->actingAs($this->admin)
            ->post(route('organization.${this.feature}s.store', $this->organization), []);
        
        $response->assertSessionHasErrors(['name']);
    }

    public function test_validates_unique_name_within_organization()
    {
        ${modelName}::factory()->create([
            'organization_id' => $this->organization->id,
            'name' => 'Existing Name',
        ]);
        
        $response = $this->actingAs($this->admin)
            ->post(route('organization.${this.feature}s.store', $this->organization), [
                'name' => 'Existing Name',
            ]);
        
        $response->assertSessionHasErrors(['name']);
    }
}`;

    // Component Test
    const componentTestPath = `resources/js/Pages/Organization/${modelName}/__tests__/${modelName}Index.test.tsx`;
    const componentTestContent = `import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ${modelName}Index from '../Index';

const mockItems = {
  data: [
    {
      id: '1',
      name: 'Test ${modelName}',
      description: 'Test description',
      is_active: true,
      created_at: '2024-01-01T00:00:00Z',
      can: {
        update: true,
        delete: true,
      },
    },
  ],
  links: {},
  meta: {},
};

const mockFilters = {
  search: '',
  active: 'all',
};

describe('${modelName}Index', () => {
  it('renders ${this.feature}s list', () => {
    render(<${modelName}Index items={mockItems} filters={mockFilters} />);
    
    expect(screen.getByText('${modelName}s')).toBeInTheDocument();
    expect(screen.getByText('Test ${modelName}')).toBeInTheDocument();
  });
  
  it('displays active status badge', () => {
    render(<${modelName}Index items={mockItems} filters={mockFilters} />);
    
    expect(screen.getByText('Active')).toBeInTheDocument();
  });
  
  it('shows add button', () => {
    render(<${modelName}Index items={mockItems} filters={mockFilters} />);
    
    expect(screen.getByText('Add ${modelName}')).toBeInTheDocument();
  });
  
  it('has search functionality', () => {
    render(<${modelName}Index items={mockItems} filters={mockFilters} />);
    
    const searchInput = screen.getByPlaceholderText('Search ${this.feature}s...');
    expect(searchInput).toBeInTheDocument();
  });
  
  it('has status filter', () => {
    render(<${modelName}Index items={mockItems} filters={mockFilters} />);
    
    const statusSelect = screen.getByDisplayValue('All Status');
    expect(statusSelect).toBeInTheDocument();
  });
});`;

    // E2E Test Plan
    const e2ePath = `tests/e2e/${this.feature}.spec.js`;
    const e2eContent = `// E2E Test Plan for ${modelName}
// Framework: Playwright

import { test, expect } from '@playwright/test';

test.describe('${modelName} Management', () => {
  test.beforeEach(async ({ page }) => {
    // Login as admin
    await page.goto('/login');
    await page.fill('input[name="email"]', 'admin@example.com');
    await page.fill('input[name="password"]', 'password');
    await page.click('button[type="submit"]');
    
    // Navigate to ${this.feature}s
    await page.goto('/org/test-org/${this.feature}s');
  });
  
  test('can view ${this.feature}s list', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('${modelName}s');
    await expect(page.locator('table')).toBeVisible();
  });
  
  test('can create new ${this.feature}', async ({ page }) => {
    // Click add button
    await page.click('button:has-text("Add ${modelName}")');
    
    // Fill form
    await page.fill('input[name="name"]', 'Test ${modelName}');
    await page.fill('textarea[name="description"]', 'Test description');
    
    // Submit
    await page.click('button:has-text("Create ${modelName}")');
    
    // Verify redirect and success message
    await expect(page).toHaveURL(/\\/${this.feature}s\\/[\\w-]+$/);
    await expect(page.locator('.toast-success')).toContainText('created successfully');
  });
  
  test('can edit ${this.feature}', async ({ page }) => {
    // Click edit button on first row
    await page.click('table tbody tr:first-child button[aria-label="Edit"]');
    
    // Update name
    await page.fill('input[name="name"]', 'Updated ${modelName}');
    
    // Submit
    await page.click('button:has-text("Update ${modelName}")');
    
    // Verify success
    await expect(page.locator('.toast-success')).toContainText('updated successfully');
  });
  
  test('can delete ${this.feature}', async ({ page }) => {
    // Click delete button on first row
    await page.click('table tbody tr:first-child button[aria-label="Delete"]');
    
    // Confirm deletion
    await page.click('button:has-text("Confirm")');
    
    // Verify success
    await expect(page.locator('.toast-success')).toContainText('deleted successfully');
  });
  
  test('can search ${this.feature}s', async ({ page }) => {
    // Type in search box
    await page.fill('input[type="search"]', 'test');
    await page.press('input[type="search"]', 'Enter');
    
    // Verify URL has search param
    await expect(page).toHaveURL(/search=test/);
  });
  
  test('can filter by status', async ({ page }) => {
    // Select active filter
    await page.selectOption('select', '1');
    
    // Verify URL has active param
    await expect(page).toHaveURL(/active=1/);
  });
  
  test('validates required fields', async ({ page }) => {
    // Go to create page
    await page.click('button:has-text("Add ${modelName}")');
    
    // Submit without filling required fields
    await page.click('button:has-text("Create ${modelName}")');
    
    // Check for validation errors
    await expect(page.locator('text=The name field is required')).toBeVisible();
  });
});`;

    this.newFiles.push(
      { path: unitTestPath, content: unitTestContent },
      { path: featureTestPath, content: featureTestContent },
      { path: componentTestPath, content: componentTestContent },
      { path: e2ePath, content: e2eContent }
    );

    this.commands.push(
      `php artisan test --filter=${modelName}`,
      `npm test -- ${modelName}`
    );

    return this.output();
  }

  generateDocs() {
    const modelName = this.capitalize(this.feature);
    const docsPath = `docs/features/${this.feature}.md`;
    
    const content = `# ${modelName} Feature Documentation

## Overview
The ${modelName} feature provides comprehensive management capabilities for ${this.feature}s within the multi-tenant e-commerce platform.

## Architecture

### Domain Model
- **Model**: \`App\\Models\\${modelName}\`
- **Table**: \`${this.feature}s\`
- **Primary Key**: UUID v4
- **Soft Deletes**: Yes
- **Timestamps**: Yes

### Key Components
1. **Repository Layer**: \`${modelName}Repository\` - Data access abstraction
2. **Service Layer**: \`${modelName}Service\` - Business logic encapsulation
3. **Controller**: \`${modelName}Controller\` - HTTP request handling
4. **API Resource**: \`${modelName}Resource\` - JSON response formatting
5. **Policy**: \`${modelName}Policy\` - Authorization rules

## API Endpoints

### REST API
| Method | Endpoint | Description | Authorization |
|--------|----------|-------------|---------------|
| GET | /api/org/{org}/${this.feature}s | List all ${this.feature}s | viewAny |
| GET | /api/org/{org}/${this.feature}s/{id} | Get single ${this.feature} | view |
| POST | /api/org/{org}/${this.feature}s | Create new ${this.feature} | create |
| PUT | /api/org/{org}/${this.feature}s/{id} | Update ${this.feature} | update |
| DELETE | /api/org/{org}/${this.feature}s/{id} | Delete ${this.feature} | delete |

### Request/Response Schemas

#### Create/Update Request
\`\`\`json
{
  "name": "string, required, max:255",
  "description": "string, optional, max:1000",
  "metadata": "object, optional",
  "is_active": "boolean, optional, default:true"
}
\`\`\`

#### Response
\`\`\`json
{
  "id": "uuid",
  "organization_id": "uuid",
  "name": "string",
  "description": "string|null",
  "metadata": "object|null",
  "is_active": "boolean",
  "created_at": "ISO 8601 datetime",
  "updated_at": "ISO 8601 datetime",
  "can": {
    "update": "boolean",
    "delete": "boolean"
  }
}
\`\`\`

## Authorization

### Roles & Permissions
| Role | viewAny | view | create | update | delete |
|------|---------|------|--------|--------|--------|
| super_admin | ✅ | ✅ | ✅ | ✅ | ✅ |
| admin | ✅ | ✅ | ✅ | ✅ | ✅ |
| shop_admin | ✅ | ✅ | ❌ | ❌ | ❌ |
| user | ❌ | ❌ | ❌ | ❌ | ❌ |

### Tenant Scoping
- All ${this.feature}s are automatically scoped to the current organization
- Cross-organization access is prevented at the policy level
- Soft deletes maintain data integrity

## UI Components

### Pages
- **Index**: \`/org/{org}/${this.feature}s\` - List view with search, filter, and pagination
- **Show**: \`/org/{org}/${this.feature}s/{id}\` - Detail view
- **Create**: \`/org/{org}/${this.feature}s/create\` - Creation form
- **Edit**: \`/org/{org}/${this.feature}s/{id}/edit\` - Edit form

### Features
- Real-time search
- Status filtering (active/inactive)
- Column sorting
- Bulk actions
- Responsive design
- Dark theme support

## Business Rules

1. **Unique Names**: ${modelName} names must be unique within an organization
2. **Soft Deletes**: Deleted ${this.feature}s are retained for audit purposes
3. **Cascade Deletes**: When an organization is deleted, all associated ${this.feature}s are deleted
4. **Activity Logging**: All CRUD operations are logged for audit trail

## Events

### Domain Events
- \`${modelName}Created\` - Fired after successful creation
- \`${modelName}Updated\` - Fired after successful update
- \`${modelName}Deleted\` - Fired after soft delete
- \`${modelName}Restored\` - Fired after restoration

### Event Listeners
- Activity logger
- Cache invalidation
- Webhook dispatcher (if configured)

## Testing

### Test Coverage
- **Unit Tests**: Model, Repository, Service, Resource
- **Feature Tests**: Controller endpoints, Authorization
- **Component Tests**: React components, Forms
- **E2E Tests**: Full user workflows

### Running Tests
\`\`\`bash
# Backend tests
php artisan test --filter=${modelName}

# Frontend tests
npm test -- ${modelName}

# E2E tests
npx playwright test ${this.feature}
\`\`\`

## Performance Considerations

### Caching
- Individual ${this.feature}s cached for 1 hour
- Organization-scoped lists tagged for targeted invalidation
- Cache cleared on create/update/delete

### Database Optimization
- Indexes on: organization_id, is_active, created_at
- Composite index on (organization_id, is_active)
- UUID primary keys for distributed systems

### Query Optimization
- Eager loading of relationships
- Pagination with default 15 items per page
- Selective field loading in API resources

## Configuration

### Environment Variables
\`\`\`env
${this.feature.toUpperCase()}_CACHE_TTL=3600
${this.feature.toUpperCase()}_PER_PAGE=15
${this.feature.toUpperCase()}_MAX_EXPORT=1000
\`\`\`

### Feature Flags
\`\`\`php
'features' => [
    '${this.feature}_management' => env('FEATURE_${this.feature.toUpperCase()}_MANAGEMENT', true),
    '${this.feature}_bulk_import' => env('FEATURE_${this.feature.toUpperCase()}_BULK_IMPORT', false),
    '${this.feature}_export' => env('FEATURE_${this.feature.toUpperCase()}_EXPORT', true),
]
\`\`\`

## Deployment

### Migration Commands
\`\`\`bash
# Run migrations
php artisan migrate

# Rollback if needed
php artisan migrate:rollback --step=1

# Seed sample data (development only)
php artisan db:seed --class=${modelName}Seeder
\`\`\`

### Cache Commands
\`\`\`bash
# Clear ${this.feature} cache
php artisan cache:clear --tags=${this.feature}

# Warm cache
php artisan ${this.feature}:cache-warm
\`\`\`

## Monitoring

### Key Metrics
- Average response time: < 200ms
- Cache hit rate: > 80%
- Error rate: < 0.1%
- Concurrent users: Support 100+

### Health Checks
- Database connectivity
- Cache availability
- Queue processing
- API endpoint availability

## Changelog

### Version 1.0.0 (Initial Release)
- Basic CRUD operations
- Multi-tenant support
- Role-based access control
- API resources
- React UI components
- Comprehensive test coverage

## Future Enhancements
- Bulk import/export functionality
- Advanced filtering and search
- Webhook integrations
- Real-time updates via WebSockets
- Mobile app API endpoints
- GraphQL support

---
Generated: ${new Date().toISOString()}
Feature: ${this.feature}
Mode: Full-Stack Agentic`;

    this.newFiles.push({
      path: docsPath,
      content
    });

    return this.output();
  }

  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  output() {
    const output = {
      feature: this.feature,
      mode: this.mode,
      summary: `Generated ${this.mode} for ${this.feature}`,
      files: {
        new: this.newFiles,
        modified: this.diffs
      },
      commands: this.commands,
      tests: this.tests
    };

    // Print summary
    console.log('\n📋 Summary:');
    console.log(`  - New files: ${this.newFiles.length}`);
    console.log(`  - Modified files: ${this.diffs.length}`);
    console.log(`  - Commands to run: ${this.commands.length}`);
    console.log(`  - Tests generated: ${this.tests.length}`);

    if (this.commands.length > 0) {
      console.log('\n🔧 Commands to execute:');
      this.commands.forEach(cmd => console.log(`  $ ${cmd}`));
    }

    if (this.tests.length > 0) {
      console.log('\n🧪 Tests to run:');
      this.tests.forEach(test => console.log(`  $ ${test.command}`));
    }

    return output;
  }
}

// CLI usage
if (require.main === module) {
  const args = process.argv.slice(2);
  const mode = args.find(a => a.startsWith('--mode='))?.split('=')[1];
  const feature = args.find(a => a.startsWith('--feature='))?.split('=')[1];
  
  if (!mode || !feature) {
    console.error('Usage: feature-fsa.js --mode=<mode> --feature=<name>');
    console.error('Modes: migration, model, repository, service, controller, resource, ui, tests, docs');
    process.exit(1);
  }
  
  const fsa = new FeatureFSA(feature, mode);
  fsa.execute();
}

module.exports = FeatureFSA;