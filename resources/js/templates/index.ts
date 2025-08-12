/**
 * Central export for all templates
 * Only templates listed here can be used in pages
 */

export { DashboardTemplate } from './DashboardTemplate'
export { FormTemplate } from './FormTemplate'
export { TableTemplate } from './TableTemplate'
export { AuthTemplate } from './AuthTemplate'

// Export types
export type {
  TemplateProps,
  DashboardTemplateProps,
  FormTemplateProps,
  AuthTemplateProps,
  TableTemplateProps,
  DetailTemplateProps,
  EmptyStateTemplateProps,
  ErrorTemplateProps,
  StatData,
  ActionData,
  ColumnDefinition,
  PaginationData,
  BreadcrumbItem
} from './types'

// Export base template utilities
export { BaseTemplate, useTemplate, createTemplate } from './BaseTemplate'