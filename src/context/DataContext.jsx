import { createContext, useContext, useState, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { mapColumns, getVal, toNum, toDate, toMonthKey } from '../utils/columnMapper';

const DataContext = createContext(null);

export const useData = () => useContext(DataContext);

export const DataProvider = ({ children }) => {
  const [rawRows, setRawRows] = useState([]);
  const [mapping, setMapping] = useState({});
  const [missingColumns, setMissingColumns] = useState([]);
  const [fileName, setFileName] = useState('');
  const [sheets, setSheets] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [workbook, setWorkbook] = useState(null);
  const [dateRange, setDateRange] = useState({ start: null, end: null });
  const [globalFilters, setGlobalFilters] = useState({ kam: 'All', customer: 'All' });
  const [loaded, setLoaded] = useState(false);
  const [parsing, setParsing] = useState(false);

  const REQUIRED_UPLOAD_COLUMNS = ['date','salesValue','grossProfit','kam','target','achieved','customerName','outstanding'];

  // Parse workbook for a given sheet name
  const loadSheet = useCallback((wb, sheetName) => {
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: null, raw: true });
    const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
    const { mapping: m, missing } = mapColumns(headers);
    setRawRows(rows);
    setMapping(m);
    setMissingColumns(missing);
    setSelectedSheet(sheetName);
  }, []);

  const parseFile = useCallback((file) => {
    setParsing(true);
    setLoaded(false);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: 'array', cellDates: false });
        setWorkbook(wb);
        setSheets(wb.SheetNames);
        setFileName(file.name);
        loadSheet(wb, wb.SheetNames[0]);
      } catch (err) {
        console.error('Excel parse error:', err);
      } finally {
        setParsing(false);
      }
    };
    reader.readAsArrayBuffer(file);
  }, [loadSheet]);

  const switchSheet = useCallback((sheetName) => {
    if (workbook) loadSheet(workbook, sheetName);
  }, [workbook, loadSheet]);

  const confirmLoad = useCallback(() => {
    setLoaded(true);
  }, []);

  const resetData = useCallback(() => {
    setRawRows([]);
    setMapping({});
    setMissingColumns([]);
    setFileName('');
    setSheets([]);
    setSelectedSheet('');
    setWorkbook(null);
    setDateRange({ start: null, end: null });
    setGlobalFilters({ kam: 'All', customer: 'All' });
    setLoaded(false);
    setParsing(false);
  }, []);

  // Date-filtered rows
  const filteredRows = useMemo(() => {
    if (!rawRows.length) return [];
    let rows = rawRows;
    const { start, end } = dateRange;
    if (start || end) {
      rows = rows.filter(row => {
        const d = toDate(getVal(row, mapping, 'date'));
        if (!d) return true;
        if (start && d < new Date(start)) return false;
        if (end && d > new Date(end)) return false;
        return true;
      });
    }

    if (globalFilters.kam !== 'All') {
      rows = rows.filter(row => getVal(row, mapping, 'kam', 'Unknown') === globalFilters.kam);
    }
    
    if (globalFilters.customer !== 'All') {
      rows = rows.filter(row => getVal(row, mapping, 'customerName', 'Unknown') === globalFilters.customer);
    }

    return rows;
  }, [rawRows, mapping, dateRange, globalFilters]);

  const uniqueKams = useMemo(() => {
    const kams = new Set();
    rawRows.forEach(r => kams.add(getVal(r, mapping, 'kam', 'Unknown')));
    return Array.from(kams).sort();
  }, [rawRows, mapping]);

  const uniqueCustomers = useMemo(() => {
    const custs = new Set();
    let rows = rawRows;
    if (globalFilters.kam !== 'All') {
      rows = rows.filter(r => getVal(r, mapping, 'kam', 'Unknown') === globalFilters.kam);
    }
    rows.forEach(r => custs.add(getVal(r, mapping, 'customerName', 'Unknown')));
    return Array.from(custs).sort();
  }, [rawRows, mapping, globalFilters.kam]);

  // ── Computed Aggregations ────────────────────────────────────────────

  // Section 2: Sales Overview
  const salesOverview = useMemo(() => {
    const byMonth = {};
    let totalSales = 0, totalGP = 0;
    filteredRows.forEach(row => {
      const sv = toNum(getVal(row, mapping, 'salesValue'));
      const gp = toNum(getVal(row, mapping, 'grossProfit'));
      const mk = toMonthKey(getVal(row, mapping, 'date')) || 'Unknown';
      totalSales += sv;
      totalGP += gp;
      if (!byMonth[mk]) byMonth[mk] = { month: mk, sales: 0, gp: 0 };
      byMonth[mk].sales += sv;
      byMonth[mk].gp += gp;
    });
    const trend = Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month));
    const margin = totalSales > 0 ? (totalGP / totalSales) * 100 : 0;
    return { totalSales, totalGP, margin, trend };
  }, [filteredRows, mapping]);

  // Section 3: GP by Battery Count
  const gpByBattery = useMemo(() => {
    const groups = {};
    filteredRows.forEach(row => {
      const batt = getVal(row, mapping, 'batteries');
      const gp = toNum(getVal(row, mapping, 'grossProfit'));
      const key = batt !== null ? String(batt) : 'Unknown';
      if (!groups[key]) groups[key] = { batteries: key, totalGP: 0, count: 0 };
      groups[key].totalGP += gp;
      groups[key].count += 1;
    });
    return Object.values(groups)
      .map(g => ({ ...g, avgGP: g.count > 0 ? g.totalGP / g.count : 0 }))
      .sort((a, b) => {
        const an = parseInt(a.batteries, 10), bn = parseInt(b.batteries, 10);
        if (!isNaN(an) && !isNaN(bn)) return an - bn;
        return a.batteries.localeCompare(b.batteries);
      });
  }, [filteredRows, mapping]);

  // Section 4: Quantity Target vs Achieved by KAM
  const kamTargetAchieved = useMemo(() => {
    const kamMap = {};
    filteredRows.forEach(row => {
      const kam = getVal(row, mapping, 'kam', 'Unknown');
      const customer = getVal(row, mapping, 'customerName', 'Unknown');
      
      // Use explicit quantity targets if available, else 0
      let qtyTarget = toNum(getVal(row, mapping, 'quantityTarget')) || 0;
      let qtyAchieved = toNum(getVal(row, mapping, 'batteries')) || toNum(getVal(row, mapping, 'quantity')) || 0;

      if (!kamMap[kam]) {
        kamMap[kam] = { 
          kam, 
          qtyTarget: 0, 
          qtyAchieved: 0,
          customers: {}
        };
      }
      
      kamMap[kam].qtyAchieved += qtyAchieved;
      kamMap[kam].qtyTarget += qtyTarget;

      // Track customer level data
      if (!kamMap[kam].customers[customer]) {
        kamMap[kam].customers[customer] = {
          name: customer,
          qtyTarget: 0,
          qtyAchieved: 0
        };
      }
      kamMap[kam].customers[customer].qtyAchieved += qtyAchieved;
      kamMap[kam].customers[customer].qtyTarget += qtyTarget;
    });

    return Object.values(kamMap).map(k => {
      const customers = Object.values(k.customers).map(c => ({
        name: c.name,
        target: c.qtyTarget,
        achieved: c.qtyAchieved,
        pct: c.qtyTarget > 0 ? (c.qtyAchieved / c.qtyTarget) * 100 : (c.qtyAchieved > 0 ? 100 : 0) // If no target, show 100% if achieved >0, else 0
      }));
      
      return {
        kam: k.kam,
        target: k.qtyTarget,
        achieved: k.qtyAchieved,
        pct: k.qtyTarget > 0 ? (k.qtyAchieved / k.qtyTarget) * 100 : (k.qtyAchieved > 0 ? 100 : 0),
        customers
      };
    });
  }, [filteredRows, mapping]);

  // Section 5: KAM-wise Payments
  const kamPayments = useMemo(() => {
    const map = {};
    filteredRows.forEach(row => {
      const kam = getVal(row, mapping, 'kam', 'Unknown');
      const billed = toNum(getVal(row, mapping, 'totalBilled') ?? getVal(row, mapping, 'salesValue'));
      const received = toNum(getVal(row, mapping, 'paymentReceived'));
      const outstanding = toNum(getVal(row, mapping, 'outstanding'));
      if (!map[kam]) map[kam] = { kam, billed: 0, received: 0, outstanding: 0 };
      map[kam].billed += billed;
      map[kam].received += received;
      map[kam].outstanding += outstanding || (billed - received); // Use explicit if available, else calculate
    });
    return Object.values(map).map(d => ({
      ...d,
      yetToAchieve: d.outstanding,
      pctCollected: d.billed > 0 ? (d.received / d.billed) * 100 : 0,
    })).sort((a, b) => b.billed - a.billed);
  }, [filteredRows, mapping]);

  // Section 5b: KAM-wise Profitability
  const kamProfitability = useMemo(() => {
    const map = {};
    filteredRows.forEach(row => {
      const kam = getVal(row, mapping, 'kam', 'Unknown');
      const gp = toNum(getVal(row, mapping, 'grossProfit'));
      const qty = toNum(getVal(row, mapping, 'quantity') ?? getVal(row, mapping, 'batteries'));
      if (!map[kam]) map[kam] = { kam, totalGP: 0, totalQty: 0, count: 0 };
      map[kam].totalGP += gp;
      map[kam].totalQty += qty;
      map[kam].count += 1;
    });
    return Object.values(map).map(k => ({
      kam: k.kam,
      grossProfit: k.totalGP,
      totalQuantity: k.totalQty,
      gpPerBattery: k.totalQty > 0 ? k.totalGP / k.totalQty : 0,
      avgProfit: k.count > 0 ? k.totalGP / k.count : 0,
    })).sort((a, b) => b.grossProfit - a.grossProfit);
  }, [filteredRows, mapping]);

  // Section 6: Financial Summary (KAM-wise Expenses)
  const financialSummary = useMemo(() => {
    let totalExpenses = 0, totalGP = 0;
    const kamExpenses = {};
    filteredRows.forEach(row => {
      const exp = toNum(getVal(row, mapping, 'expenses'));
      const gp = toNum(getVal(row, mapping, 'grossProfit'));
      const kam = getVal(row, mapping, 'kam', 'Unknown');
      totalExpenses += exp;
      totalGP += gp;
      if (exp > 0) {
        if (!kamExpenses[kam]) kamExpenses[kam] = 0;
        kamExpenses[kam] += exp;
      }
    });
    const netProfit = totalGP - totalExpenses;
    const expensePie = Object.entries(kamExpenses).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    return { totalExpenses, totalGP, netProfit, expensePie };
  }, [filteredRows, mapping]);

  const summaryStats = useMemo(() => {
    let totalQuantity = 0;
    let totalDiscount = 0;
    let orderDateCount = 0;
    let totalSales = 0;
    let totalGP = 0;

    filteredRows.forEach(row => {
      totalQuantity += toNum(getVal(row, mapping, 'quantity'));
      totalDiscount += toNum(getVal(row, mapping, 'discount'));
      totalSales += toNum(getVal(row, mapping, 'salesValue'));
      totalGP += toNum(getVal(row, mapping, 'grossProfit'));
      const dateVal = getVal(row, mapping, 'date');
      if (dateVal) {
        const d = toDate(dateVal);
        if (d) orderDateCount += 1;
      }
    });

    // Compute total loss from kamTargetAchieved
    let totalLoss = 0;
    kamTargetAchieved.forEach(k => {
      const loss = k.target - k.achieved;
      if (loss > 0) totalLoss += loss;
    });

    return {
      totalQuantity,
      totalDiscount,
      orderDateCount,
      totalSales,
      totalGP,
      totalLoss,
    };
  }, [filteredRows, mapping, kamTargetAchieved]);

  // Section 7: Customer Segmentation
  const customerSegmentation = useMemo(() => {
    const map = {};
    filteredRows.forEach(row => {
      const segment = getVal(row, mapping, 'customerSegment', 'Unassigned');
      const customer = getVal(row, mapping, 'customerName', 'Unknown');
      const sales = toNum(getVal(row, mapping, 'salesValue'));
      const gp = toNum(getVal(row, mapping, 'grossProfit'));
      const key = String(segment);
      if (!map[key]) map[key] = { segment: key, customers: {}, totalRevenue: 0, totalGP: 0, count: 0 };
      map[key].totalRevenue += sales;
      map[key].totalGP += gp;
      map[key].count += 1;
      if (!map[key].customers[customer]) map[key].customers[customer] = { name: customer, sales: 0, gp: 0 };
      map[key].customers[customer].sales += sales;
      map[key].customers[customer].gp += gp;
    });
    return Object.values(map).map(s => ({
      ...s,
      avgGP: s.count > 0 ? s.totalGP / s.count : 0,
      customerList: Object.values(s.customers).sort((a, b) => b.sales - a.sales),
    })).sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [filteredRows, mapping]);

  // Section 8: Aging Analysis
  const agingAnalysis = useMemo(() => {
    const BUCKETS = [
      { key: 'b0_10', label: '0–10', min: 0, max: 10 },
      { key: 'b10_25', label: '10–25', min: 10, max: 25 },
      { key: 'b25plus', label: '25+', min: 25, max: Infinity },
    ];
    const kamMap = {};
    const customerMap = {};

    filteredRows.forEach(row => {
      const kam = getVal(row, mapping, 'kam', 'Unknown');
      const customer = getVal(row, mapping, 'customerName', 'Unknown');
      const days = toNum(getVal(row, mapping, 'agingDays'));
      const outstanding = toNum(getVal(row, mapping, 'outstanding') ?? getVal(row, mapping, 'salesValue'));

      const bucket = BUCKETS.find(b => days >= b.min && days < b.max) || BUCKETS[BUCKETS.length - 1];

      // KAM aggregation
      if (!kamMap[kam]) {
        kamMap[kam] = { kam };
        BUCKETS.forEach(b => { kamMap[kam][b.key] = 0; });
        kamMap[kam].total = 0;
      }
      kamMap[kam][bucket.key] += outstanding;
      kamMap[kam].total += outstanding;

      // Customer aggregation
      const ck = `${customer}|||${kam}`;
      if (!customerMap[ck]) {
        customerMap[ck] = { customer, kam };
        BUCKETS.forEach(b => { customerMap[ck][b.key] = 0; });
        customerMap[ck].total = 0;
      }
      customerMap[ck][bucket.key] += outstanding;
      customerMap[ck].total += outstanding;
    });

    return {
      buckets: BUCKETS,
      byKAM: Object.values(kamMap).sort((a, b) => b.total - a.total),
      byCustomer: Object.values(customerMap).sort((a, b) => b.total - a.total),
    };
  }, [filteredRows, mapping]);

  // Section 9: Unolo Review
  const unoloReview = useMemo(() => {
    const kamMap = {};
    let totalVisits = 0;
    let totalProductive = 0;
    let totalKms = 0;

    filteredRows.forEach(row => {
      const kam = getVal(row, mapping, 'kam', 'Unknown');
      const visits = toNum(getVal(row, mapping, 'unoloVisits'));
      const productive = toNum(getVal(row, mapping, 'unoloProductive'));
      const kms = toNum(getVal(row, mapping, 'unoloKms'));

      totalVisits += visits;
      totalProductive += productive;
      totalKms += kms;

      if (!kamMap[kam]) {
        kamMap[kam] = { kam, visits: 0, productive: 0, kms: 0 };
      }
      kamMap[kam].visits += visits;
      kamMap[kam].productive += productive;
      kamMap[kam].kms += kms;
    });

    const kamStats = Object.values(kamMap).map(k => ({
      ...k,
      conversionPct: k.visits > 0 ? (k.productive / k.visits) * 100 : 0
    })).sort((a, b) => b.visits - a.visits);

    return { totalVisits, totalProductive, totalKms, kamStats };
  }, [filteredRows, mapping]);

  // Preview rows (first 5)
  const previewRows = useMemo(() => rawRows.slice(0, 5), [rawRows]);

  const uploadIssues = useMemo(() => {
    const requiredMissing = missingColumns.filter(col => REQUIRED_UPLOAD_COLUMNS.includes(col));
    const invalidRows = [];
    const numericFields = ['salesValue','grossProfit','target','achieved','outstanding','totalBilled','paymentReceived','agingDays'];

    rawRows.slice(0, 30).forEach((row, index) => {
      if (invalidRows.length >= 5) return;
      numericFields.forEach((key) => {
        const value = getVal(row, mapping, key);
        if (value !== null && value !== undefined && value !== '') {
          let parsed;
          if (typeof value === 'number') {
            parsed = value;
          } else {
            const cleaned = String(value).replace(/[₹$,%\s]/g, '').replace(/,/g, '');
            parsed = parseFloat(cleaned);
          }
          if (!Number.isFinite(parsed) || String(parsed) === 'NaN') {
            invalidRows.push({ row: index + 1, field: key, value });
          }
        }
      });
    });

    const dateColumn = mapping.date;
    if (dateColumn) {
      rawRows.slice(0, 30).forEach((row, index) => {
        if (invalidRows.length >= 5) return;
        const value = row[dateColumn];
        if (value && !toDate(value)) {
          invalidRows.push({ row: index + 1, field: 'date', value });
        }
      });
    }

    return { requiredMissing, invalidRows };
  }, [rawRows, mapping, missingColumns]);

  const value = {
    rawRows, filteredRows, mapping, missingColumns,
    fileName, sheets, selectedSheet,
    dateRange, setDateRange, globalFilters, setGlobalFilters,
    uniqueKams, uniqueCustomers,
    loaded, parsing,
    parseFile, switchSheet, confirmLoad, resetData,
    previewRows,
    uploadIssues,
    // Aggregations
    salesOverview, gpByBattery, kamTargetAchieved,
    kamPayments, kamProfitability, financialSummary, customerSegmentation, agingAnalysis, unoloReview,
    summaryStats,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};
