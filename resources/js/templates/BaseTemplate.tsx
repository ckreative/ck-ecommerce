import { Component, ReactNode } from 'react'
import { validateTemplateSlot, getTemplate } from '@/lib/component-registry'
import type { TemplateProps, TemplateMetadata } from './types'

/**
 * Base template class for all templates
 * Provides validation and slot management
 */
export abstract class BaseTemplate<P extends TemplateProps = TemplateProps> extends Component<P> {
  protected abstract templateId: string
  protected metadata: TemplateMetadata | null = null

  constructor(props: P) {
    super(props)
    this.validateTemplate()
  }

  /**
   * Validate template on mount
   */
  componentDidMount() {
    this.validateTemplate()
  }

  /**
   * Validate template configuration
   */
  protected validateTemplate(): void {
    if (process.env.NODE_ENV === 'development') {
      // Check for forbidden props
      if ('className' in this.props || 'style' in this.props) {
        console.error(
          `Template "${this.templateId}" received forbidden props (className or style). ` +
          'Templates should not accept these props.'
        )
      }

      // Load template metadata
      const template = getTemplate(this.templateId)
      if (template) {
        this.metadata = template as unknown as TemplateMetadata
        
        // Validate required props
        Object.entries(this.metadata.props).forEach(([propName, propDef]) => {
          if (propDef.required && !(propName in this.props)) {
            console.error(
              `Template "${this.templateId}" is missing required prop: ${propName}`
            )
          }
        })
      }
    }
  }

  /**
   * Validate slot content
   */
  protected validateSlot(slotName: string, content: ReactNode): boolean {
    if (process.env.NODE_ENV === 'development' && this.metadata) {
      const errors = validateTemplateSlot(this.templateId, slotName, [content])
      if (errors.length > 0) {
        errors.forEach(error => console.error(error))
        return false
      }
    }
    return true
  }

  /**
   * Render a slot with validation
   */
  protected renderSlot(slotName: string, content?: ReactNode): ReactNode {
    if (!content) {
      // Check if slot is required
      if (this.metadata?.slots[slotName]?.required) {
        console.warn(`Required slot "${slotName}" is empty in template "${this.templateId}"`)
      }
      return null
    }

    this.validateSlot(slotName, content)
    return content
  }

  /**
   * Get template-specific styles (predefined, no inline styles)
   */
  protected getStyles(): Record<string, string> {
    // Return CSS module classes or predefined class names
    // These should be defined in the component registry
    return {}
  }
}

/**
 * Functional base template hook
 * For function components
 */
export function useTemplate(templateId: string, props: any): void {
  if (process.env.NODE_ENV === 'development') {
    // Check for forbidden props
    if ('className' in props || 'style' in props) {
      console.error(
        `Template "${templateId}" received forbidden props (className or style). ` +
        'Templates should not accept these props.'
      )
    }

    // Load and validate template
    const template = getTemplate(templateId)
    if (template) {
      // Validate required props
      Object.entries(template.props).forEach(([propName, propDef]) => {
        if (propDef.required && !(propName in props)) {
          console.error(
            `Template "${templateId}" is missing required prop: ${propName}`
          )
        }
      })
    }
  }
}

/**
 * Create a validated template component
 */
export function createTemplate<P extends TemplateProps>(
  templateId: string,
  render: (props: P) => ReactNode
): (props: P) => ReactNode {
  return (props: P) => {
    useTemplate(templateId, props)
    return render(props)
  }
}