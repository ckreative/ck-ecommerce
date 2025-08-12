import registryData from '@/../.claude/components/registry.json'
import type { ComponentRegistry, Component, Template, RegistryRules } from './types'

class ComponentRegistryManager {
  private registry: ComponentRegistry
  private componentCache: Map<string, Component> = new Map()
  private templateCache: Map<string, Template> = new Map()

  constructor() {
    this.registry = registryData as ComponentRegistry
    this.initializeCache()
  }

  private initializeCache(): void {
    // Cache components
    Object.entries(this.registry.components).forEach(([name, component]) => {
      this.componentCache.set(name, component)
      this.componentCache.set(component.id, component)
    })

    // Cache templates
    Object.entries(this.registry.templates).forEach(([name, template]) => {
      this.templateCache.set(name, template)
      this.templateCache.set(template.id, template)
    })
  }

  /**
   * Get a component by name or ID
   */
  getComponent(nameOrId: string): Component | undefined {
    return this.componentCache.get(nameOrId)
  }

  /**
   * Get a template by name or ID
   */
  getTemplate(nameOrId: string): Template | undefined {
    return this.templateCache.get(nameOrId)
  }

  /**
   * Check if a component is registered
   */
  isComponentRegistered(name: string): boolean {
    return this.componentCache.has(name)
  }

  /**
   * Check if a template is registered
   */
  isTemplateRegistered(name: string): boolean {
    return this.templateCache.has(name)
  }

  /**
   * Get all components in a category
   */
  getComponentsByCategory(category: string): Component[] {
    return Array.from(this.componentCache.values()).filter(
      comp => comp.category === category && !comp.id.includes(comp.id)
    )
  }

  /**
   * Get all templates in a category
   */
  getTemplatesByCategory(category: string): Template[] {
    return Array.from(this.templateCache.values()).filter(
      tmpl => tmpl.category === category && !tmpl.id.includes(tmpl.id)
    )
  }

  /**
   * Validate component props against registry
   */
  validateComponentProps(componentName: string, props: Record<string, any>): string[] {
    const errors: string[] = []
    const component = this.getComponent(componentName)

    if (!component) {
      errors.push(`Component "${componentName}" is not registered`)
      return errors
    }

    // Check required props
    Object.entries(component.props).forEach(([propName, propDef]) => {
      if (propDef.required && !(propName in props)) {
        errors.push(`Missing required prop "${propName}" for component "${componentName}"`)
      }

      // Validate enum values
      if (propDef.type === 'enum' && propName in props) {
        if (!propDef.values?.includes(props[propName])) {
          errors.push(
            `Invalid value "${props[propName]}" for prop "${propName}". ` +
            `Expected one of: ${propDef.values?.join(', ')}`
          )
        }
      }

      // Validate types
      if (propName in props) {
        const actualType = typeof props[propName]
        const expectedType = propDef.type

        if (expectedType === 'boolean' && actualType !== 'boolean') {
          errors.push(`Prop "${propName}" must be a boolean`)
        } else if (expectedType === 'string' && actualType !== 'string') {
          errors.push(`Prop "${propName}" must be a string`)
        } else if (expectedType === 'number' && actualType !== 'number') {
          errors.push(`Prop "${propName}" must be a number`)
        } else if (expectedType === 'function' && actualType !== 'function') {
          errors.push(`Prop "${propName}" must be a function`)
        }
      }
    })

    // Check for unknown props
    Object.keys(props).forEach(propName => {
      if (!(propName in component.props) && propName !== 'children' && propName !== 'className') {
        errors.push(`Unknown prop "${propName}" for component "${componentName}"`)
      }
    })

    return errors
  }

  /**
   * Validate template slot usage
   */
  validateTemplateSlot(
    templateName: string,
    slotName: string,
    components: string[]
  ): string[] {
    const errors: string[] = []
    const template = this.getTemplate(templateName)

    if (!template) {
      errors.push(`Template "${templateName}" is not registered`)
      return errors
    }

    const slot = template.slots[slotName]
    if (!slot) {
      errors.push(`Slot "${slotName}" does not exist in template "${templateName}"`)
      return errors
    }

    // Check allowed components
    if (!slot.allowedComponents.includes('*')) {
      components.forEach(comp => {
        if (!slot.allowedComponents.includes(comp)) {
          errors.push(
            `Component "${comp}" is not allowed in slot "${slotName}" of template "${templateName}"`
          )
        }
      })
    }

    return errors
  }

  /**
   * Get registry rules
   */
  getRules(): RegistryRules {
    return this.registry.rules
  }

  /**
   * Check if strict mode is enabled
   */
  isStrictMode(): boolean {
    return this.registry.strictMode
  }

  /**
   * Get all registered component names
   */
  getAllComponentNames(): string[] {
    return Object.keys(this.registry.components)
  }

  /**
   * Get all registered template names
   */
  getAllTemplateNames(): string[] {
    return Object.keys(this.registry.templates)
  }

  /**
   * Get component import path
   */
  getComponentImportPath(componentName: string): string | undefined {
    const component = this.getComponent(componentName)
    if (!component) return undefined

    // Convert file path to import path
    return component.path.replace('resources/js/', '@/').replace('.tsx', '')
  }

  /**
   * Get template import path
   */
  getTemplateImportPath(templateName: string): string | undefined {
    const template = this.getTemplate(templateName)
    if (!template) return undefined

    // Convert file path to import path
    return template.path.replace('resources/js/', '@/').replace('.tsx', '')
  }

  /**
   * Check if a component can be used in a template slot
   */
  canUseComponentInSlot(
    componentName: string,
    templateName: string,
    slotName: string
  ): boolean {
    const template = this.getTemplate(templateName)
    if (!template) return false

    const slot = template.slots[slotName]
    if (!slot) return false

    return slot.allowedComponents.includes('*') || 
           slot.allowedComponents.includes(componentName)
  }

  /**
   * Get component documentation
   */
  getComponentDocs(componentName: string): string {
    const component = this.getComponent(componentName)
    if (!component) return ''

    const props = Object.entries(component.props)
      .map(([name, def]) => {
        const required = def.required ? ' (required)' : ''
        const defaultVal = def.default ? ` = ${def.default}` : ''
        return `  ${name}: ${def.type}${defaultVal}${required}`
      })
      .join('\n')

    return `Component: ${componentName}
Category: ${component.category}
Source: ${component.source}
Path: ${component.path}

Props:
${props}

Exports: ${component.exports.named.join(', ')}
`
  }
}

// Create singleton instance
const registry = new ComponentRegistryManager()

// Export functions
export const getComponent = registry.getComponent.bind(registry)
export const getTemplate = registry.getTemplate.bind(registry)
export const isComponentRegistered = registry.isComponentRegistered.bind(registry)
export const isTemplateRegistered = registry.isTemplateRegistered.bind(registry)
export const validateComponentProps = registry.validateComponentProps.bind(registry)
export const validateTemplateSlot = registry.validateTemplateSlot.bind(registry)
export const getRules = registry.getRules.bind(registry)
export const isStrictMode = registry.isStrictMode.bind(registry)
export const getAllComponentNames = registry.getAllComponentNames.bind(registry)
export const getAllTemplateNames = registry.getAllTemplateNames.bind(registry)
export const getComponentImportPath = registry.getComponentImportPath.bind(registry)
export const getTemplateImportPath = registry.getTemplateImportPath.bind(registry)
export const canUseComponentInSlot = registry.canUseComponentInSlot.bind(registry)
export const getComponentDocs = registry.getComponentDocs.bind(registry)
export const getComponentsByCategory = registry.getComponentsByCategory.bind(registry)
export const getTemplatesByCategory = registry.getTemplatesByCategory.bind(registry)

// Export the registry instance for advanced usage
export default registry