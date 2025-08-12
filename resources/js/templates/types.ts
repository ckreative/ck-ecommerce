import { ReactNode } from 'react'

/**
 * Base template props that all templates should extend
 */
export interface TemplateProps {
  children?: ReactNode
  className?: never // Explicitly disallow className
  style?: never // Explicitly disallow style
}

/**
 * Dashboard template props
 */
export interface DashboardTemplateProps extends TemplateProps {
  title: string
  description?: string
  stats?: StatData[]
  content: ReactNode
  actions?: ActionData[]
  sidebar?: ReactNode
}

/**
 * Form template props
 */
export interface FormTemplateProps extends TemplateProps {
  title: string
  description?: string
  onSubmit: (data: any) => void | Promise<void>
  fields: ReactNode
  actions: ReactNode
  errors?: Record<string, string[]>
}

/**
 * Auth template props
 */
export interface AuthTemplateProps extends TemplateProps {
  title: string
  subtitle?: string
  status?: string
  fields: Array<{
    type: 'email' | 'password' | 'text' | 'checkbox'
    name: string
    label: string
    value: any
    autoComplete?: string
    error?: string
    checked?: boolean
    onChange: (value: any) => void
  }>
  submitLabel: string
  processing: boolean
  onSubmit: (e: React.FormEvent) => void
  showLogo?: boolean
}

/**
 * Table template props
 */
export interface TableTemplateProps extends TemplateProps {
  title: string
  description?: string
  data: any[]
  columns: ColumnDefinition[]
  actions?: ActionData[]
  filters?: ReactNode
  pagination?: PaginationData
}

/**
 * Detail template props
 */
export interface DetailTemplateProps extends TemplateProps {
  title: string
  subtitle?: string
  breadcrumbs?: BreadcrumbItem[]
  content: ReactNode
  sidebar?: ReactNode
  actions?: ActionData[]
}

/**
 * Empty state template props
 */
export interface EmptyStateTemplateProps extends TemplateProps {
  title: string
  description: string
  icon?: ReactNode
  actions?: ActionData[]
}

/**
 * Error template props
 */
export interface ErrorTemplateProps extends TemplateProps {
  code: number | string
  title: string
  description: string
  actions?: ActionData[]
}

// Supporting types
export interface StatData {
  title: string
  value: string | number
  change?: string
  trend?: 'up' | 'down' | 'neutral'
  icon?: ReactNode
}

export interface ActionData {
  label: string
  onClick?: () => void
  href?: string
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost'
  icon?: ReactNode
  disabled?: boolean
}

export interface ColumnDefinition {
  key: string
  label: string
  sortable?: boolean
  width?: string | number
  align?: 'left' | 'center' | 'right'
  render?: (value: any, row: any) => ReactNode
}

export interface PaginationData {
  currentPage: number
  totalPages: number
  perPage: number
  total: number
  from: number
  to: number
  onPageChange: (page: number) => void
}

export interface BreadcrumbItem {
  label: string
  href?: string
  current?: boolean
}

// Template slot definitions
export interface TemplateSlot<T = any> {
  name: string
  required: boolean
  allowedComponents: string[]
  props?: T
}

// Template metadata
export interface TemplateMetadata {
  id: string
  name: string
  category: 'layout' | 'page' | 'section'
  description: string
  slots: Record<string, TemplateSlot>
  props: Record<string, any>
}

// Template validation
export interface TemplateValidation {
  validateSlot(slotName: string, components: ReactNode[]): boolean
  validateProps(props: any): boolean
  getRequiredSlots(): string[]
  getAllowedComponents(slotName: string): string[]
}