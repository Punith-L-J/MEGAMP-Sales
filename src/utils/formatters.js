/**
 * formatters.js
 * Indian number system formatting utilities.
 */

/**
 * Format a number using the Indian numbering system with ₹ prefix.
 * 1000 -> ₹1,000
 * 100000 -> ₹1,00,000
 * 10000000 -> ₹1,00,00,000
 */
export const formatINR = (value, decimals = 0) => {
  if (value === null || value === undefined || isNaN(value)) return '₹0';
  const num = Math.abs(Number(value));
  const sign = Number(value) < 0 ? '-' : '';

  // Use Indian locale for formatting
  const formatted = num.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}₹${formatted}`;
};

/**
 * Compact Indian format: crores/lakhs abbreviation.
 */
export const formatINRCompact = (value) => {
  if (value === null || value === undefined || isNaN(value)) return '₹0';
  const num = Math.abs(Number(value));
  const sign = Number(value) < 0 ? '-' : '';
  if (num >= 1_00_00_000) return `${sign}₹${(num / 1_00_00_000).toFixed(2)} Cr`;
  if (num >= 1_00_000) return `${sign}₹${(num / 1_00_000).toFixed(2)} L`;
  if (num >= 1000) return `${sign}₹${(num / 1000).toFixed(1)}K`;
  return `${sign}₹${num.toFixed(0)}`;
};

/**
 * Format percentage.
 */
export const formatPct = (value, decimals = 1) => {
  if (value === null || value === undefined || isNaN(value)) return '0%';
  return `${Number(value).toFixed(decimals)}%`;
};

/**
 * Format plain number with Indian commas.
 */
export const formatNum = (value, decimals = 0) => {
  if (value === null || value === undefined || isNaN(value)) return '0';
  return Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

/**
 * Month key (YYYY-MM) to display label (e.g. "Apr 25").
 */
export const monthLabel = (key) => {
  if (!key) return '';
  const [year, month] = key.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[parseInt(month, 10) - 1]} ${String(year).slice(2)}`;
};

/**
 * Export an array of objects to CSV and trigger download.
 */
export const exportToCSV = (data, filename = 'export.csv') => {
  if (!data || data.length === 0) return;
  const headers = Object.keys(data[0]);
  const rows = data.map(row =>
    headers.map(h => {
      const val = row[h];
      if (val === null || val === undefined) return '';
      const s = String(val);
      return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};
