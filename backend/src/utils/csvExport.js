function escapeCsvValue(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(columns, rows) {
  const header = columns.map((col) => escapeCsvValue(col.label)).join(',');
  const body = rows.map((row) =>
    columns
      .map((col) => {
        const val = typeof col.accessor === 'function' ? col.accessor(row) : row[col.key];
        return escapeCsvValue(val);
      })
      .join(',')
  );
  return [header, ...body].join('\r\n');
}
