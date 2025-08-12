import { createTemplate } from './BaseTemplate'
import type { DashboardTemplateProps } from './types'

// Import only registered components
// These imports will be validated by ESLint
import { Heading } from '@/catalyst/heading'
import { Button } from '@/catalyst/button'
import { Divider } from '@/catalyst/divider'
import { Text } from '@/catalyst/text'

/**
 * Dashboard template for consistent page layout
 * All dashboard pages should use this template
 */
export const DashboardTemplate = createTemplate<DashboardTemplateProps>(
  'dashboard-template',
  ({ title, description, stats, content, actions, sidebar }) => {
    const mapVariantToButtonProps = (variant?: string) => {
      switch (variant) {
        case 'outline':
          return { outline: true } as const
        case 'ghost':
          return { plain: true } as const
        case 'secondary':
          return { color: 'zinc' } as const
        case 'primary':
        default:
          return { color: 'indigo' } as const
      }
    }
    return (
      <div data-template="dashboard">
        <div data-slot="header">
          <div data-layout="header-content">
            <div>
              <Heading className="">{title}</Heading>
              {description && (
                <Text>{description}</Text>
              )}
            </div>
            {actions && (
              <div data-slot="actions">
                {actions.map((action, index) => (
                  <Button
                    key={index}
                    {...mapVariantToButtonProps(action.variant)}
                    href={action.href}
                    onClick={action.onClick}
                    disabled={action.disabled}
                  >
                    {action.icon}
                    {action.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>

        {stats && stats.length > 0 && (
          <>
            <Divider className="" />
            <div data-slot="stats">
              <div data-layout="stats-grid">
                {stats.map((stat, index) => (
                  <div key={index} data-component="stat-card">
                    {stat.icon && (
                      <div data-icon="stat">{stat.icon}</div>
                    )}
                    <div>
                      <Text>{stat.title}</Text>
                      <Heading level={2}>{stat.value}</Heading>
                      {stat.change && (
                        <Text data-trend={stat.trend}>
                          {stat.change}
                        </Text>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        <Divider className="" />

        <div data-layout="main-content">
          {sidebar ? (
            <>
              <div data-slot="content">
                {content}
              </div>
              <div data-slot="sidebar">
                {sidebar}
              </div>
            </>
          ) : (
            <div data-slot="content" data-full-width>
              {content}
            </div>
          )}
        </div>
      </div>
    )
  }
)