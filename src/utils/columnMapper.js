/**
 * columnMapper.js
 * Maps various Excel column name variations to canonical keys.
 * All matching is case-insensitive and trims whitespace.
 */

export const COLUMN_ALIASES = {
  date: ['date', 'invoice date', 'invoicedate', 'month', 'invoice_date', 'txn date', 'bill date'],
  salesValue: ['sales value', 'salesvalue', 'revenue', 'amount', 'sales', 'net sales', 'net revenue', 'invoice amount', 'billed amount'],
  grossProfit: ['gross profit', 'grossprofit', 'gp', 'gross_profit', 'gross margin'],
  batteries: ['number of batteries', 'no. of batteries', 'no of batteries', 'battery count', 'batteries', 'battery_count', 'no_of_batteries'],
  kam: ['kam', 'key account manager', 'sales person', 'salesperson', 'sales rep', 'account manager', 'rm', 'relationship manager'],
  target: ['target', 'target %', 'target_pct', 'targetpct', 'target percent', 'sales target', 'target amount'],
  achieved: ['achieved', 'achieved %', 'achieved_pct', 'achievedpct', 'achievement', 'achievement %', 'actuals', 'actual', 'achieved amount'],
  quantityTarget: ['quantity target', 'target quantity', 'qty target', 'target qty', 'battery target'],
  quantityAchieved: ['quantity achieved', 'achieved quantity', 'qty achieved', 'achieved qty', 'battery achieved'],
  dealerName: ['dealer name', 'dealer', 'dealername', 'distributor', 'distributor name', 'party name', 'party'],
  paymentReceived: ['payment received', 'paymentreceived', 'amount paid', 'amount_paid', 'receipt', 'received', 'collection'],
  outstanding: ['outstanding', 'balance', 'outstanding amount', 'outstanding_amount', 'pending', 'due amount'],
  expenses: ['expenses', 'total expenses', 'expense', 'expense category', 'expense_category', 'cost', 'total cost'],
  customerName: ['customer name', 'customername', 'customer', 'client', 'client name', 'account', 'account name'],
  customerSegment: ['customer segment', 'segment', 'level', 'customer level', 'customerlevel', 'tier', 'category', 'customer_segment'],
  agingDays: ['aging days', 'agingdays', 'due days', 'duedays', 'invoice age', 'invoiceage', 'days outstanding', 'aging', 'overdue days'],
  totalBilled: ['total billed', 'totalbilled', 'billed amount', 'billed', 'invoice value', 'invoiced'],
  quantity: ['quantity', 'qty', 'order quantity', 'quantity ordered', 'qty ordered', 'units'],
  discount: ['discount', 'discount amount', 'discountamt', 'discount_amt', 'rebate', 'promo discount'],
  unoloVisits: ['unolo visits', 'visits', 'total visits'],
  unoloProductive: ['unolo productive', 'productive visits', 'productive'],
  unoloKms: ['unolo kms', 'kms', 'distance', 'distance travelled'],
};

/**
 * Build a lookup map from lowercase column name -> canonical key.
 */
const buildLookup = () => {
  const lookup = {};
  for (const [canonicalKey, aliases] of Object.entries(COLUMN_ALIASES)) {
    for (const alias of aliases) {
      lookup[alias.toLowerCase().trim()] = canonicalKey;
    }
  }
  return lookup;
};

const LOOKUP = buildLookup();

/**
 * Given the headers of an Excel sheet, return a mapping:
 * { canonicalKey: actualColumnName }
 */
export const mapColumns = (headers) => {
  const mapping = {};
  const missing = [];

  for (const header of headers) {
    const normalized = String(header).toLowerCase().trim();
    const canonical = LOOKUP[normalized];
    if (canonical && !mapping[canonical]) {
      mapping[canonical] = header;
    }
  }

  for (const key of Object.keys(COLUMN_ALIASES)) {
    if (!mapping[key]) missing.push(key);
  }

  return { mapping, missing };
};

/**
 * Get value from a row using the canonical key mapping.
 */
export const getVal = (row, mapping, canonicalKey, fallback = null) => {
  const col = mapping[canonicalKey];
  if (!col) return fallback;
  const v = row[col];
  let finalVal = v === undefined || v === null || v === '' ? fallback : v;
  
  // Normalize Uvaraj and Thanga into a single KAM
  if (canonicalKey === 'kam' && typeof finalVal === 'string') {
    const lower = finalVal.toLowerCase();
    if (lower.includes('uvaraj') || lower.includes('uvraj') || lower.includes('thanga')) {
      finalVal = 'Thanga TN';
    }
  }
  
  return finalVal;
};

/**
 * Parse a numeric value safely, stripping currency symbols and commas.
 */
export const toNum = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const s = String(value).replace(/[₹$,%\s]/g, '').replace(/,/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Parse a date value and return a JS Date or null.
 */
export const toDate = (value) => {
  if (!value) return null;
  // Excel serial number
  if (typeof value === 'number' && value > 1000) {
    const d = new Date(Math.round((value - 25569) * 86400 * 1000));
    return isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
};

/**
 * Format a date to YYYY-MM string for grouping.
 */
export const toMonthKey = (dateVal) => {
  const d = toDate(dateVal);
  if (!d) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
