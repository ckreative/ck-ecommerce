#!/usr/bin/env node

/**
 * Template Engine - Generates actual code for Laravel and React
 * Provides templates for all common patterns in the application
 */

class TemplateEngine {
  /**
   * Generate Laravel migration file content
   */
  generateMigration(tableName, fields = {}) {
    const tableNameSingular = this.singularize(tableName);
    const fieldsCode = this.generateMigrationFields(fields);
    
    return `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('${tableName}', function (Blueprint $table) {
            $table->uuid('id')->primary();
${fieldsCode}
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('${tableName}');
    }
};`;
  }

  /**
   * Generate migration fields
   */
  generateMigrationFields(fields) {
    const lines = [];
    
    for (const [name, config] of Object.entries(fields)) {
      let line = '            ';
      
      if (config.type === 'foreign') {
        line += `$table->foreignUuid('${name}')->constrained('${config.table || name}')`;
        if (config.onDelete) {
          line += `->onDelete('${config.onDelete}')`;
        }
      } else if (config.type === 'string') {
        line += `$table->string('${name}')`;
        if (config.unique) line += '->unique()';
        if (config.nullable) line += '->nullable()';
        if (config.default !== undefined) line += `->default('${config.default}')`;
      } else if (config.type === 'text') {
        line += `$table->text('${name}')`;
        if (config.nullable) line += '->nullable()';
      } else if (config.type === 'boolean') {
        line += `$table->boolean('${name}')`;
        if (config.default !== undefined) line += `->default(${config.default})`;
      } else if (config.type === 'decimal') {
        line += `$table->decimal('${name}', ${config.precision || 10}, ${config.scale || 2})`;
        if (config.nullable) line += '->nullable()';
      } else if (config.type === 'integer') {
        line += `$table->integer('${name}')`;
        if (config.unsigned) line += '->unsigned()';
        if (config.nullable) line += '->nullable()';
      } else if (config.type === 'json') {
        line += `$table->json('${name}')`;
        if (config.nullable) line += '->nullable()';
      } else if (config.type === 'timestamp') {
        line += `$table->timestamp('${name}')`;
        if (config.nullable) line += '->nullable()';
      } else if (config.type === 'softDeletes') {
        line += `$table->softDeletes()`;
      }
      
      line += ';';
      lines.push(line);
      
      if (config.index) {
        lines.push(`            $table->index('${name}');`);
      }
    }
    
    return lines.join('\\n');
  }

  /**
   * Generate Laravel model file content
   */
  generateModel(modelName, config = {}) {
    const relationships = this.generateRelationships(config.relationships || {});
    const fillable = config.fillable || [];
    const casts = config.casts || {};
    const traits = config.traits || ['HasUuid'];
    
    return `<?php

namespace App\\Models;

${traits.includes('HasUuid') ? "use App\\Traits\\HasUuid;\\n" : ''}use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;
use Illuminate\\Database\\Eloquent\\Model;
${config.softDeletes ? "use Illuminate\\Database\\Eloquent\\SoftDeletes;\\n" : ''}${this.generateRelationshipImports(config.relationships || {})}

class ${modelName} extends Model
{
    use HasFactory${traits.map(t => ', ' + t).join('')}${config.softDeletes ? ', SoftDeletes' : ''};

    /**
     * The attributes that are mass assignable.
     *
     * @var array<string>
     */
    protected $fillable = [
${fillable.map(f => `        '${f}'`).join(',\\n')}
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
${Object.entries(casts).map(([k, v]) => `        '${k}' => '${v}'`).join(',\\n')}
    ];
${relationships}
}`;
  }

  /**
   * Generate relationship methods
   */
  generateRelationships(relationships) {
    const methods = [];
    
    for (const [name, config] of Object.entries(relationships)) {
      const returnType = this.getRelationshipReturnType(config.type);
      methods.push(`
    /**
     * Get the ${name} ${config.description || 'relationship'}.
     */
    public function ${name}(): ${returnType}
    {
        return $this->${config.type}(${config.model}::class${config.params ? ', ' + config.params : ''});
    }`);
    }
    
    return methods.join('\\n');
  }

  /**
   * Generate relationship imports
   */
  generateRelationshipImports(relationships) {
    const types = new Set();
    
    for (const config of Object.values(relationships)) {
      types.add(this.getRelationshipReturnType(config.type));
    }
    
    return Array.from(types).map(type => 
      `use Illuminate\\Database\\Eloquent\\Relations\\${type};`
    ).join('\\n');
  }

  /**
   * Get relationship return type
   */
  getRelationshipReturnType(type) {
    const map = {
      'hasMany': 'HasMany',
      'hasOne': 'HasOne',
      'belongsTo': 'BelongsTo',
      'belongsToMany': 'BelongsToMany',
      'morphMany': 'MorphMany',
      'morphTo': 'MorphTo'
    };
    return map[type] || 'Relation';
  }

  /**
   * Generate Laravel controller file content
   */
  generateController(controllerName, config = {}) {
    const modelName = config.model || controllerName.replace('Controller', '');
    const resourceName = config.resource || `${modelName}Resource`;
    const requestName = config.request || `${modelName}Request`;
    const methods = config.methods || ['index', 'store', 'show', 'update', 'destroy'];
    
    return `<?php

namespace App\\Http\\Controllers;

use App\\Http\\Requests\\${requestName};
use App\\Http\\Resources\\${resourceName};
use App\\Models\\${modelName};
use Illuminate\\Http\\Request;
use Illuminate\\Http\\Resources\\Json\\AnonymousResourceCollection;

class ${controllerName} extends Controller
{
${methods.includes('index') ? this.generateIndexMethod(modelName, resourceName) : ''}
${methods.includes('store') ? this.generateStoreMethod(modelName, requestName, resourceName) : ''}
${methods.includes('show') ? this.generateShowMethod(modelName, resourceName) : ''}
${methods.includes('update') ? this.generateUpdateMethod(modelName, requestName, resourceName) : ''}
${methods.includes('destroy') ? this.generateDestroyMethod(modelName) : ''}
}`;
  }

  generateIndexMethod(model, resource) {
    return `    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = ${model}::query();
        
        // Add filters here
        if ($request->has('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }
        
        $items = $query->paginate($request->per_page ?? 15);
        
        return ${resource}::collection($items);
    }`;
  }

  generateStoreMethod(model, request, resource) {
    return `
    /**
     * Store a newly created resource in storage.
     */
    public function store(${request} $request): ${resource}
    {
        $item = ${model}::create($request->validated());
        
        return new ${resource}($item);
    }`;
  }

  generateShowMethod(model, resource) {
    const modelVar = model.toLowerCase();
    return `
    /**
     * Display the specified resource.
     */
    public function show(${model} $${modelVar}): ${resource}
    {
        return new ${resource}($${modelVar});
    }`;
  }

  generateUpdateMethod(model, request, resource) {
    const modelVar = model.toLowerCase();
    return `
    /**
     * Update the specified resource in storage.
     */
    public function update(${request} $request, ${model} $${modelVar}): ${resource}
    {
        $${modelVar}->update($request->validated());
        
        return new ${resource}($${modelVar});
    }`;
  }

  generateDestroyMethod(model) {
    const modelVar = model.toLowerCase();
    return `
    /**
     * Remove the specified resource from storage.
     */
    public function destroy(${model} $${modelVar})
    {
        $${modelVar}->delete();
        
        return response()->noContent();
    }`;
  }

  /**
   * Generate React component with TypeScript
   */
  generateReactComponent(componentName, config = {}) {
    const props = config.props || {};
    const imports = config.imports || [];
    const hooks = config.hooks || [];
    
    return `import React${hooks.length > 0 ? ', { ' + hooks.join(', ') + ' }' : ''} from 'react';
${imports.map(imp => `import ${imp};`).join('\\n')}

interface ${componentName}Props {
${Object.entries(props).map(([name, type]) => `  ${name}: ${type};`).join('\\n')}
}

export const ${componentName}: React.FC<${componentName}Props> = ({
${Object.keys(props).join(',\\n  ')}
}) => {
  ${config.body || `return (
    <div className="p-4">
      <h2 className="text-xl font-semibold">${componentName}</h2>
      {/* Component content */}
    </div>
  );`}
};`;
  }

  /**
   * Generate Zod schema
   */
  generateZodSchema(schemaName, fields = {}) {
    const fieldDefinitions = [];
    
    for (const [name, config] of Object.entries(fields)) {
      let definition = `  ${name}: `;
      
      if (config.type === 'string') {
        definition += 'z.string()';
        if (config.email) definition += '.email()';
        if (config.min) definition += `.min(${config.min})`;
        if (config.max) definition += `.max(${config.max})`;
      } else if (config.type === 'number') {
        definition += 'z.number()';
        if (config.min) definition += `.min(${config.min})`;
        if (config.max) definition += `.max(${config.max})`;
      } else if (config.type === 'boolean') {
        definition += 'z.boolean()';
      } else if (config.type === 'date') {
        definition += 'z.date()';
      } else if (config.type === 'enum') {
        definition += `z.enum([${config.values.map(v => `'${v}'`).join(', ')}])`;
      } else if (config.type === 'uuid') {
        definition += 'z.string().uuid()';
      }
      
      if (config.optional) definition += '.optional()';
      if (config.nullable) definition += '.nullable()';
      if (config.default !== undefined) {
        definition += `.default(${typeof config.default === 'string' ? `'${config.default}'` : config.default})`;
      }
      
      fieldDefinitions.push(definition + ',');
    }
    
    return `import { z } from 'zod';

export const ${schemaName}Schema = z.object({
${fieldDefinitions.join('\\n')}
});

export type ${schemaName} = z.infer<typeof ${schemaName}Schema>;`;
  }

  /**
   * Generate API route definitions
   */
  generateRoutes(resourceName, controllerName) {
    return `Route::prefix('${this.pluralize(resourceName.toLowerCase())}')->group(function () {
    Route::get('/', [${controllerName}::class, 'index']);
    Route::post('/', [${controllerName}::class, 'store']);
    Route::get('/{${resourceName.toLowerCase()}}', [${controllerName}::class, 'show']);
    Route::put('/{${resourceName.toLowerCase()}}', [${controllerName}::class, 'update']);
    Route::delete('/{${resourceName.toLowerCase()}}', [${controllerName}::class, 'destroy']);
});`;
  }

  /**
   * Generate permission seeder data
   */
  generatePermissionSeeder(resources) {
    const permissions = [];
    
    for (const resource of resources) {
      const actions = ['view', 'create', 'update', 'delete', 'archive'];
      for (const action of actions) {
        permissions.push({
          name: `${resource}.${action}`,
          resource: resource,
          action: action,
          display_name: `${this.capitalize(action)} ${this.capitalize(resource)}`,
          description: `Can ${action} ${resource}`
        });
      }
    }
    
    return permissions;
  }

  // Utility methods
  singularize(word) {
    if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
    if (word.endsWith('es')) return word.slice(0, -2);
    if (word.endsWith('s')) return word.slice(0, -1);
    return word;
  }

  pluralize(word) {
    if (word.endsWith('y')) return word.slice(0, -1) + 'ies';
    if (word.endsWith('s')) return word + 'es';
    return word + 's';
  }

  capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}

module.exports = TemplateEngine;