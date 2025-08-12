export interface PropDefinition {
  type: 'string' | 'number' | 'boolean' | 'function' | 'ReactNode' | 'enum' | 'array' | 'object' | 'string|number'
  values?: string[]
  default?: any
  required: boolean
  description?: string
}

export interface Component {
  id: string
  category: 'ui' | 'form' | 'data' | 'layout' | 'typography' | 'navigation' | 'feedback'
  source: 'catalyst' | 'tailwind-plus' | 'custom' | 'headless-ui' | 'heroicons'
  adaptedFrom?: string
  path: string
  exports: {
    default: boolean
    named: string[]
  }
  props: Record<string, PropDefinition>
  catalystMapping?: {
    component?: string
    styles?: string[]
    cssVariables?: string[]
  }
  dependencies?: string[]
  tests?: {
    eslint?: string
    unit?: string
    accessibility?: string
  }
}

export interface TemplateSlot {
  required: boolean
  allowedComponents: string[]
}

export interface TemplateProp {
  type: string
  required: boolean
}

export interface Template {
  id: string
  path: string
  category: 'layout' | 'page' | 'section'
  slots: Record<string, TemplateSlot>
  props: Record<string, TemplateProp>
}

export interface RegistryRules {
  noInlineStyles: boolean
  noDirectTailwind: boolean
  onlyRegistryComponents: boolean
  requireTemplates: boolean
  validateProps?: boolean
  enforceCategories?: boolean
}

export interface ComponentRegistry {
  version: string
  strictMode: boolean
  lastUpdated?: string
  components: Record<string, Component>
  templates: Record<string, Template>
  rules: RegistryRules
  categories: Record<string, string>
}

// Component import helper types
export type ComponentImport<T extends keyof ComponentRegistry['components']> = 
  ComponentRegistry['components'][T]['exports']['named'][number]

export type TemplateImport<T extends keyof ComponentRegistry['templates']> = T

// Props helper types
export type ComponentProps<T extends keyof ComponentRegistry['components']> = {
  [K in keyof ComponentRegistry['components'][T]['props']]: 
    ComponentRegistry['components'][T]['props'][K]['type'] extends 'string' ? string :
    ComponentRegistry['components'][T]['props'][K]['type'] extends 'number' ? number :
    ComponentRegistry['components'][T]['props'][K]['type'] extends 'boolean' ? boolean :
    ComponentRegistry['components'][T]['props'][K]['type'] extends 'function' ? Function :
    ComponentRegistry['components'][T]['props'][K]['type'] extends 'ReactNode' ? React.ReactNode :
    ComponentRegistry['components'][T]['props'][K]['type'] extends 'enum' ? 
      ComponentRegistry['components'][T]['props'][K]['values'][number] :
    any
}

export type TemplateProps<T extends keyof ComponentRegistry['templates']> = {
  [K in keyof ComponentRegistry['templates'][T]['props']]: 
    ComponentRegistry['templates'][T]['props'][K]['required'] extends true ?
      any : any | undefined
}

// Validation result types
export interface ValidationError {
  component?: string
  template?: string
  prop?: string
  slot?: string
  message: string
  severity: 'error' | 'warning'
}

export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
  warnings: ValidationError[]
}