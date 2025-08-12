import { createTemplate } from './BaseTemplate'
import type { TableTemplateProps } from './types'

// Import only registered components
import { Heading } from '@/catalyst/heading'
import { Button } from '@/catalyst/button'
import { Table, TableHead, TableBody, TableRow, TableHeader, TableCell } from '@/catalyst/table'
import { Divider } from '@/catalyst/divider'
import { Text } from '@/catalyst/text'

/**
 * Table template for consistent data tables
 * All table pages should use this template
 */
export const TableTemplate = createTemplate<TableTemplateProps>(
  'table-template',
  ({ title, description, data, columns, actions, filters, pagination }) => {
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
      <div data-template="table">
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

        {filters && (
          <>
            <Divider className="" />
            <div data-slot="filters">
              {filters}
            </div>
          </>
        )}

        <Divider className="" />

        <div data-slot="table">
          <Table className="">
            <TableHead className="">
              <TableRow className="" href={undefined} target={undefined} title={undefined}>
                {columns.map((column) => (
                  <TableHeader
                    className=""
                    key={column.key}
                    data-align={column.align}
                    data-sortable={column.sortable}
                  >
                    {column.label}
                  </TableHeader>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {data.length === 0 ? (
                <TableRow className="" href={undefined} target={undefined} title={undefined}>
                  <TableCell className="" colSpan={columns.length} data-empty>
                    No data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, rowIndex) => (
                  <TableRow 
                    className="" 
                    key={rowIndex} 
                    href={row._rowHref} 
                    target={row._rowTarget} 
                    title={row._rowTitle}
                  >
                    {columns.map((column) => (
                      <TableCell
                        className=""
                        key={column.key}
                        data-align={column.align}
                      >
                        {column.render
                          ? column.render(row[column.key], row)
                          : row[column.key]}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {pagination && (
          <>
            <Divider className="" />
            <div data-slot="pagination">
              <div data-component="pagination">
                <Text>
                  Showing {pagination.from} to {pagination.to} of {pagination.total} results
                </Text>
                <div data-component="pagination-controls">
                  <Button
                    outline
                    onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
                    disabled={pagination.currentPage === 1}
                  >
                    Previous
                  </Button>
                  <Text>
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </Text>
                  <Button
                    outline
                    onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
                    disabled={pagination.currentPage === pagination.totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    )
  }
)