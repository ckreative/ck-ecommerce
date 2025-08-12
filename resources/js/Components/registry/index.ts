/**
 * Central export for all registered components
 * Only components exported here can be used in the application
 */

// Re-export Catalyst components through registry
export { Button } from '@/catalyst/button'
export { Badge } from '@/catalyst/badge'
export { Heading, Subheading } from '@/catalyst/heading'
export { Table, TableHead, TableBody, TableRow, TableHeader, TableCell } from '@/catalyst/table'
export { Input } from '@/catalyst/input'
export { Select } from '@/catalyst/select'
export { Checkbox } from '@/catalyst/checkbox'
export { Radio } from '@/catalyst/radio'
export { Textarea } from '@/catalyst/textarea'
export { Link } from '@/catalyst/link'
export { Text } from '@/catalyst/text'
export { Divider } from '@/catalyst/divider'
export { Dialog } from '@/catalyst/dialog'
export { Alert } from '@/catalyst/alert'
export { Avatar } from '@/catalyst/avatar'
export { Dropdown } from '@/catalyst/dropdown'
export { Switch } from '@/catalyst/switch'
export { Pagination } from '@/catalyst/pagination'

// Custom registered components
export { StatCard, StatGrid } from './StatCard'

// Export types
export type { StatCardProps } from './StatCard'