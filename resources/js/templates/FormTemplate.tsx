import { createTemplate } from './BaseTemplate'
import type { FormTemplateProps } from './types'

// Import only registered components
import { Heading } from '@/catalyst/heading'
import { Button } from '@/catalyst/button'
import { Divider } from '@/catalyst/divider'

/**
 * Form template for consistent form layouts
 * All form pages should use this template
 */
export const FormTemplate = createTemplate<FormTemplateProps>(
  'form-template',
  ({ title, description, onSubmit, fields, actions, errors }) => {
    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault()
      onSubmit(e)
    }

    return (
      <div data-template="form">
        <div data-slot="header">
          <Heading className="">{title}</Heading>
          {description && (
            <p data-text="description">{description}</p>
          )}
        </div>

        <Divider className="" />

        <form onSubmit={handleSubmit} data-slot="form">
          {errors && Object.keys(errors).length > 0 && (
            <div data-component="error-summary">
              <p data-text="error-title">Please correct the following errors:</p>
              <ul>
                {Object.entries(errors).map(([field, messages]) => (
                  <li key={field}>
                    <strong>{field}:</strong> {messages.join(', ')}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div data-slot="fields">
            {fields}
          </div>

          <Divider className="" />

          <div data-slot="actions">
            {actions}
          </div>
        </form>
      </div>
    )
  }
)