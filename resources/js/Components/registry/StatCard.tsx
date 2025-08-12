import { ReactNode } from 'react'

interface StatCardProps {
  title: string
  value: string | number
  change?: string
  trend?: 'up' | 'down' | 'neutral'
  icon?: ReactNode
}

export function StatCard({ title, value, change, trend = 'neutral', icon }: StatCardProps) {
  return (
    <div data-component="stat-card" data-trend={trend}>
      {icon && (
        <div data-element="stat-icon">
          {icon}
        </div>
      )}
      <div data-element="stat-content">
        <p data-element="stat-title">{title}</p>
        <p data-element="stat-value">{value}</p>
        {change && (
          <p data-element="stat-change" data-trend={trend}>
            {change}
          </p>
        )}
      </div>
    </div>
  )
}

interface StatGridProps {
  stats: StatCardProps[]
}

export function StatGrid({ stats }: StatGridProps) {
  return (
    <div data-component="stat-grid">
      {stats.map((stat, index) => (
        <StatCard key={index} {...stat} />
      ))}
    </div>
  )
}