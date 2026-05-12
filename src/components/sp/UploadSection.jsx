import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useData } from '../../context/DataContext';
import {
  Upload, FileSpreadsheet, ChevronRight, AlertTriangle,
  CheckCircle, BarChart2, Zap, Target, TrendingUp, ShieldCheck
} from 'lucide-react';

const FEATURES = [
  { icon: <Target size={18} />, label: 'Target vs Achievement', desc: 'KAM-wise performance tracking' },
  { icon: <TrendingUp size={18} />, label: 'GP Battery Drivers', desc: 'Who\'s lifting vs dragging GP' },
  { icon: <Zap size={18} />, label: 'Collection Achievement', desc: 'Customer-level payment status' },
  { icon: <ShieldCheck size={18} />, label: 'Payment Collections', desc: 'KAM-wise recovery analysis' },
];

export default function UploadSection() {
  const {
    parseFile, parsing, rawRows, fileName, sheets,
    selectedSheet, switchSheet, confirmLoad,
    previewRows, missingColumns, mapping, uploadIssues,
  } = useData();
  const [dragOver, setDragOver] = useState(false);

  const onDrop = useCallback((accepted) => {
    if (accepted.length) parseFile(accepted[0]);
    setDragOver(false);
  }, [parseFile]);

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    multiple: false,
    onDragEnter: () => setDragOver(true),
    onDragLeave: () => setDragOver(false),
  });

  const mappedCount = Object.keys(mapping).length;
  const headers = previewRows.length > 0 ? Object.keys(previewRows[0]) : [];
  const isReady = rawRows.length > 0;
  const hasIssues = uploadIssues.requiredMissing.length > 0 || uploadIssues.invalidRows.length > 0;

  return (
    <div className="up-page">
      {/* ── Left Panel ── */}
      <aside className="up-sidebar">
        <div className="up-sidebar-brand">
          <div className="up-brand-icon-wrap">
            <BarChart2 size={28} />
          </div>
          <div>
            <h1 className="up-brand-name">MEGAMP</h1>
            <span className="up-brand-sub">SalesPulse Analytics</span>
          </div>
        </div>

        <div className="up-sidebar-hero">
          <h2 className="up-sidebar-title">Executive Sales Intelligence</h2>
          <p className="up-sidebar-desc">
            Upload your Excel workbook to instantly generate a live, KAM-level sales dashboard with GP analysis, collection tracking, and target vs achievement insights.
          </p>
        </div>

        <div className="up-features">
          {FEATURES.map((f, i) => (
            <div key={i} className="up-feature-item">
              <span className="up-feature-icon">{f.icon}</span>
              <div>
                <strong className="up-feature-label">{f.label}</strong>
                <span className="up-feature-desc">{f.desc}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="up-sidebar-footer">
          <span>© 2026 MEGAMP Enterprises</span>
        </div>
      </aside>

      {/* ── Right Panel ── */}
      <main className="up-main">
        <div className="up-main-inner">

          {/* Header */}
          <div className="up-main-header">
            <span className="up-step-badge">Step 1 of 3</span>
            <h2 className="up-main-title">Upload your sales workbook</h2>
            <p className="up-main-sub">Drag & drop or click to select your .xlsx / .xls file</p>
          </div>

          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`up-dropzone ${dragOver ? 'up-dropzone--active' : ''} ${parsing ? 'up-dropzone--parsing' : ''} ${rawRows.length > 0 ? 'up-dropzone--loaded' : ''}`}
          >
            <input {...getInputProps()} />
            {parsing ? (
              <div className="up-parsing">
                <div className="up-spinner" />
                <p className="up-parsing-text">Analyzing workbook structure…</p>
                <span className="up-parsing-sub">Mapping columns and validating schema</span>
              </div>
            ) : rawRows.length === 0 ? (
              <div className="up-drop-idle">
                <div className="up-drop-icon-wrap">
                  <Upload size={32} />
                </div>
                <p className="up-drop-title">Drop your Excel file here</p>
                <p className="up-drop-sub">or click anywhere in this area</p>
                <button className="up-browse-btn" type="button">Browse Files</button>
                <p className="up-drop-formats">Accepts .xlsx and .xls formats</p>
              </div>
            ) : (
              <div className="up-file-loaded">
                <div className="up-file-icon-wrap">
                  <FileSpreadsheet size={28} />
                </div>
                <div className="up-file-info">
                  <p className="up-file-name">{fileName}</p>
                  <p className="up-file-meta">{rawRows.length.toLocaleString()} rows · {headers.length} columns detected</p>
                </div>
                <CheckCircle size={22} className="up-file-check" />
              </div>
            )}
          </div>

          {/* Sheet Selector */}
          {sheets.length > 1 && (
            <div className="up-sheet-selector">
              <label className="up-sheet-label">Active Sheet</label>
              <select
                className="up-sheet-select"
                value={selectedSheet}
                onChange={e => switchSheet(e.target.value)}
              >
                {sheets.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}

          {/* Status Card */}
          {rawRows.length > 0 && (
            <div className="up-status-card">
              <div className="up-status-row">
                <div className="up-status-chip up-status-chip--ok">
                  <CheckCircle size={15} />
                  {mappedCount} columns mapped
                </div>
                {missingColumns.length > 0 ? (
                  <div className="up-status-chip up-status-chip--warn">
                    <AlertTriangle size={15} />
                    {missingColumns.length} fields missing
                  </div>
                ) : (
                  <div className="up-status-chip up-status-chip--ok">
                    <ShieldCheck size={15} />
                    Schema valid
                  </div>
                )}
              </div>

              {uploadIssues.requiredMissing.length > 0 && (
                <div className="up-warning-block">
                  <AlertTriangle size={16} />
                  <div>
                    <strong>Required columns missing:</strong>
                    <p>{uploadIssues.requiredMissing.join(', ')}</p>
                  </div>
                </div>
              )}

              {uploadIssues.invalidRows.length > 0 && (
                <div className="up-warning-block">
                  <AlertTriangle size={16} />
                  <div>
                    <strong>Data quality issues (first 30 rows):</strong>
                    {uploadIssues.invalidRows.slice(0, 3).map((issue, i) => (
                      <p key={i}>Row {issue.row}: {issue.field} — "{String(issue.value)}"</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Load Button */}
          {rawRows.length > 0 && (
            <button
              className={`up-load-btn up-load-btn--ready`}
              onClick={confirmLoad}
              disabled={!isReady}
            >
              {hasIssues ? (
                <>
                  <AlertTriangle size={20} />
                  <span>Continue anyway (missing columns)</span>
                  <ChevronRight size={20} />
                </>
              ) : (
                <>
                  <BarChart2 size={20} />
                  <span>Open SalesPulse Dashboard</span>
                  <ChevronRight size={20} />
                </>
              )}
            </button>
          )}

          {/* Guidelines */}
          <div className="up-guidelines">
            <p className="up-guidelines-title">Data Format Guidelines</p>
            <ul className="up-guidelines-list">
              <li>Clean header row — no merged cells or blank columns</li>
              <li>Dates in DD-MM-YYYY, MM/DD/YYYY, or ISO format</li>
              <li>Sales, GP, Target and Achieved must be numeric</li>
              <li>Each row = one invoice / transaction record</li>
            </ul>
          </div>
        </div>

        {/* Preview Table */}
        {previewRows.length > 0 && (
          <div className="up-preview">
            <p className="up-preview-title">📋 Data Preview — first 5 rows</p>
            <div className="up-preview-scroll">
              <table className="up-preview-table">
                <thead>
                  <tr>{headers.map(h => <th key={h}>{h}</th>)}</tr>
                </thead>
                <tbody>
                  {previewRows.map((row, i) => (
                    <tr key={i}>
                      {headers.map(h => <td key={h}>{row[h] ?? '—'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
