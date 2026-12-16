'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const numericValue = /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?%?$/;

const cellText = (row: HTMLTableRowElement, column: number) => row.cells[column]?.textContent?.trim() ?? '';

const sortRows = (body: HTMLTableSectionElement, column: number, direction: 1 | -1) => {
  const rows = Array.from(body.rows);
  const values = rows.map((row) => cellText(row, column));
  const nonEmptyValues = values.filter(Boolean);
  const isNumeric = nonEmptyValues.length > 0 && nonEmptyValues.every((value) => numericValue.test(value));

  const sortedRows = rows
    .map((row, index) => ({ row, index, value: values[index] }))
    .sort((left, right) => {
      if (!left.value) return right.value ? 1 : left.index - right.index;
      if (!right.value) return -1;

      const comparison = isNumeric
        ? Number(left.value.replaceAll(',', '').replace(/%$/, '')) -
          Number(right.value.replaceAll(',', '').replace(/%$/, ''))
        : collator.compare(left.value, right.value);

      return comparison === 0 ? left.index - right.index : comparison * direction;
    });

  body.append(...sortedRows.map(({ row }) => row));
};

const enhanceTable = (table: HTMLTableElement) => {
  const headers = Array.from(table.tHead?.rows[0]?.cells ?? []);
  const cleanups: (() => void)[] = [];

  headers.forEach((header, column) => {
    const label = header.textContent?.trim();
    if (!label) return;

    const previousSort = header.getAttribute('aria-sort');
    const button = document.createElement('button');
    const indicator = document.createElement('span');
    let direction: 1 | -1 = 1;
    let hasSorted = false;

    button.type = 'button';
    button.className = 'chtc-sortable-table__sort-button';
    button.setAttribute('aria-label', `Sort by ${label}`);
    button.title = `Sort by ${label}`;
    indicator.className = 'chtc-sortable-table__sort-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    indicator.textContent = '↕';
    button.append(indicator);
    header.append(button);
    header.setAttribute('aria-sort', 'none');

    const onClick = () => {
      direction = hasSorted ? (direction === 1 ? -1 : 1) : 1;
      hasSorted = true;

      Array.from(table.tHead?.rows[0]?.cells ?? []).forEach((otherHeader) => {
        if (otherHeader === header) return;
        otherHeader.setAttribute('aria-sort', 'none');
        const otherIndicator = otherHeader.querySelector('.chtc-sortable-table__sort-indicator');
        if (otherIndicator) otherIndicator.textContent = '↕';
      });

      header.setAttribute('aria-sort', direction === 1 ? 'ascending' : 'descending');
      indicator.textContent = direction === 1 ? '↑' : '↓';
      Array.from(table.tBodies).forEach((body) => sortRows(body, column, direction));
    };

    button.addEventListener('click', onClick);
    cleanups.push(() => {
      button.removeEventListener('click', onClick);
      button.remove();
      if (previousSort === null) header.removeAttribute('aria-sort');
      else header.setAttribute('aria-sort', previousSort);
    });
  });

  return () => cleanups.forEach((cleanup) => cleanup());
};

export default function SortableTable({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tables = Array.from(containerRef.current?.querySelectorAll('table') ?? []);
    const cleanups = tables.map(enhanceTable);
    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return (
    <Box ref={containerRef} className='chtc-sortable-table' sx={{ overflowX: 'auto', mb: 2 }}>
      {children}
    </Box>
  );
}
