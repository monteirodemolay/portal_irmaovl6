import * as React from 'react';
import { cn } from '../lib/cn';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  emptyState?: React.ReactNode;
  onRowClick?: (row: T) => void;
}

/**
 * Tabela genérica usada em todas as listagens administrativas — nenhum
 * módulo deve reimplementar uma tabela ad-hoc (docs/architecture/05-
 * componentes.md §5.7). Recebe os dados já paginados/filtrados pelo
 * servidor; não faz sorting/paginação client-side.
 *
 * No celular a tabela vira cartões empilhados (rótulo + valor de cada
 * coluna): nenhuma coluna fica cortada fora da margem nem escondida atrás
 * de rolagem horizontal. A partir de `sm` volta a tabela, rolando dentro
 * da própria caixa se precisar.
 */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  emptyState,
  onRowClick,
}: DataTableProps<T>) {
  if (rows.length === 0 && emptyState) {
    return (
      <div className="border-border bg-surface min-w-0 max-w-full rounded-lg border p-5 sm:p-10">
        {emptyState}
      </div>
    );
  }

  return (
    <>
      <ul className="flex min-w-0 max-w-full flex-col gap-3 sm:hidden">
        {rows.map((row) => (
          <li
            key={getRowId(row)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn(
              'border-border bg-surface min-w-0 max-w-full rounded-lg border p-4 shadow-sm',
              onRowClick && 'cursor-pointer',
            )}
          >
            <dl className="flex min-w-0 flex-col gap-2.5">
              {columns.map((col) => (
                <div key={col.key} className="min-w-0">
                  {col.header && (
                    <dt className="text-muted font-mono text-[11px] font-medium uppercase tracking-wide">
                      {col.header}
                    </dt>
                  )}
                  <dd className={cn('mt-0.5 min-w-0 break-words text-sm', col.className)}>
                    {col.cell(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>

      <div className="border-border bg-surface hidden max-w-full overflow-x-auto rounded-lg border shadow-sm sm:block">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="border-border border-b">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className="text-muted px-4 py-3 text-left font-mono text-xs font-medium uppercase tracking-wide"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={getRowId(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'border-border border-b last:border-0',
                  onRowClick && 'hover:bg-background/60 cursor-pointer',
                )}
              >
                {columns.map((col) => (
                  <td key={col.key} className={cn('px-4 py-3', col.className)}>
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
