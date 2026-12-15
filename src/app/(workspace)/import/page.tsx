"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { m } from "motion/react";
import { Stagger } from "@/components/motion/Stagger";
import { bentoCard, eventIn, fadeUp } from "@/components/motion/variants";
import { useMotionSafe } from "@/components/motion/useMotionSafe";
import { Page } from "@/components/hud/Page";
import { MonoLabel } from "@/components/hud/MonoLabel";
import { SectionTag } from "@/components/hud/SectionTag";
import { HudPill } from "@/components/hud/HudPill";
import { HudButton } from "@/components/hud/HudButton";
import { Ruler } from "@/components/hud/Ruler";
import { formatINR } from "@/lib/biz/money";
import {
  autoMap,
  applyOverride,
  validateRows,
  analyse,
  type Sheet,
  type Field,
  type ColumnCandidate,
  type ValidationError,
  type Analysis,
} from "@/lib/biz/excelMap";
import { cn } from "@/lib/utils";

const FIELDS: Field[] = ["date", "invoiceNo", "customer", "item", "qty", "rate", "amount", "tax"];
const FIELD_LABELS: Record<Field, string> = {
  date: "Date",
  invoiceNo: "Invoice No",
  customer: "Customer",
  item: "Item",
  qty: "Qty",
  rate: "Rate",
  amount: "Amount",
  tax: "Tax",
};

function parseCSV(text: string): Sheet {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return { header: [], rows: [] };
  const header = lines[0].split(",").map((h) => h.trim());
  const rows = lines.slice(1).map((line) =>
    line.split(",").map((cell) => cell.trim())
  );
  return { header, rows: rows as Array<readonly string[]> };
}

function downloadCSV(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export default function ImportPage() {
  const { safe } = useMotionSafe();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [mapping, setMapping] = useState<ColumnCandidate[]>([]);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [xlsxAvailable, setXlsxAvailable] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadFile = useCallback((file: File) => {
    setFile(file);
    setFileError(null);
    setSheet(null);
    setMapping([]);
    setErrors([]);
    setAnalysis(null);

    if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
      // Dynamic import of SheetJS — read as ArrayBuffer, then parse.
      file.arrayBuffer().then((buffer) => {
        import("xlsx").then((XLSX) => {
          const workbook = XLSX.read(buffer, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const json = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
          const rows = json as Array<Array<string | undefined>>;
          const header = (rows[0] || []).map((h) => String(h ?? ""));
          const dataRows = rows.slice(1).map((r) => r.map((c) => String(c ?? "")));
          const sheetData: Sheet = { header, rows: dataRows as Array<readonly string[]> };
          setSheet(sheetData);
          setMapping(autoMap(sheetData.header));
        });
      });
    } else {
      // CSV
      const text = "";
      // We need to read the file. Use FileReader.
      const reader = new FileReader();
      reader.onload = () => {
        const text = reader.result as string;
        const sheetData = parseCSV(text);
        if (sheetData.header.length === 0 || sheetData.rows.length === 0) {
          setFileError("Could not parse the file. Check that it has a header row and data rows.");
          setSheet(null);
          return;
        }
        setSheet(sheetData);
        setMapping(autoMap(sheetData.header));
      };
      reader.onerror = () => {
        setFileError("Failed to read the file.");
      };
      reader.readAsText(file);
    }
  }, []);

  // Re-run validation and analysis when sheet or mapping changes.
  useEffect(() => {
    if (!sheet || mapping.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effects
      setErrors([]);
      setAnalysis(null);
      return;
    }
    const errs = validateRows(sheet, mapping);
    setErrors(errs);
    const validRows = sheet.rows.filter((_, i) => !errs.some((e) => e.rowIndex === i + 1));
    const validSheet: Sheet = {
      header: sheet.header,
      rows: validRows as Array<readonly string[]>,
    };
    const analysisResult = analyse(validSheet, mapping, errs);
    setAnalysis(analysisResult);
  }, [sheet, mapping]);

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const files = event.dataTransfer.files;
      if (files.length > 0) {
        loadFile(files[0]);
      }
    },
    [loadFile]
  );

  const handleFileInput = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files;
      if (files && files.length > 0) {
        loadFile(files[0]);
      }
    },
    [loadFile]
  );

  const handleOverride = useCallback(
    (field: Field, columnIndex: number) => {
      setMapping((prev) => applyOverride(prev, field, columnIndex));
    },
    []
  );

  const exportCSV = useCallback(() => {
    if (!sheet || !mapping.length) return;
    const headerRow = mapping
      .filter((m) => m.columnIndex >= 0)
      .map((m) => sheet.header[m.columnIndex]);
    const rows = sheet.rows
      .filter((_, i) => !errors.some((e) => e.rowIndex === i + 1))
      .map((row) =>
        mapping
          .filter((m) => m.columnIndex >= 0)
          .map((m) => row[m.columnIndex])
          .map(csvEscape)
          .join(",")
      );
    const csv = [headerRow.map(csvEscape).join(","), ...rows].join("\n");
    downloadCSV(csv, `import_cleaned_${Date.now()}.csv`);
  }, [sheet, mapping, errors]);

  const exportWithSummary = useCallback(() => {
    if (!analysis) return;
    const summaryLines = analysis.summary.split(". ").filter(Boolean);
    const summaryCSV = summaryLines.map((line) => `summary,"${line}"`).join("\n");
    const fullCSV = summaryCSV + "\n\n" + (exportCSV as unknown as string);
    downloadCSV(fullCSV, `import_summary_${Date.now()}.csv`);
  }, [analysis, exportCSV]);

  // Try to detect xlsx availability
  useMemo(() => {
    if (file && (file.name.endsWith(".xlsx") || file.name.endsWith(".xls"))) {
      import("xlsx")
        .then(() => setXlsxAvailable(true))
        .catch(() => setXlsxAvailable(false));
    }
  }, [file]);

  const validRowCount = analysis?.validRows ?? 0;
  const invalidRowCount = analysis?.invalidRows ?? 0;

  return (
    <Page glow className="bg-transparent">
      <Stagger className="space-y-4">
        <m.div
          variants={safe(bentoCard)}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <SectionTag>Data</SectionTag>
            <h1 className="mt-3 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.015em] text-balance">
              Import.
            </h1>
            <p className="mt-2 font-sans text-sm leading-6 text-white/75">
              Drop a sales CSV or Excel file, map the columns, and export the cleaned data.
            </p>
          </div>
          <Ruler count={24} majorEvery={4} tickGap={6} className="w-32" />
        </m.div>

        {/* Dropzone */}
        <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
          <MonoLabel>Upload file</MonoLabel>
          <div
            className={cn(
              "mt-3 flex flex-col items-center gap-3 rounded-[4px] border-2 border-dashed border-white/20 bg-white/[0.02] p-8 transition-colors",
              file ? "border-white/40 bg-white/[0.04]" : "hover:border-white/40 hover:bg-white/[0.04]"
            )}
            onDrop={handleDrop}
            onDragOver={(event) => event.preventDefault()}
            role="button"
            tabIndex={0}
            aria-label="Drop a CSV or Excel file here"
            onClick={() => file == null ? (document.getElementById("file-input") as HTMLInputElement)?.click() : undefined}
          >
            {file ? (
              <>
                <svg className="size-8 text-white/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <path d="M14 2v6h6" />
                </svg>
                <div className="text-center">
                  <p className="font-mono text-[11px] text-white/80">{file.name}</p>
                  <p className="font-mono text-[10px] text-white/50">{((file.size / 1024 / 1024) | 0)} MB</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setSheet(null);
                    setMapping([]);
                    setErrors([]);
                    setAnalysis(null);
                  }}
                  className="mt-2 rounded-[3px] border border-white/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                >
                  Remove
                </button>
              </>
            ) : (
              <>
                <svg className="size-8 text-white/40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M12 15v2m0 0v2m0-2h2m-2 0H10m2 0a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2a2 2 0 012-2z" />
                  <path d="M12 2a9 9 0 100 18 9 9 0 000-18z" />
                </svg>
                <p className="font-sans text-sm text-white/75">
                  Drop a sales CSV or Excel file here, or click to browse.
                </p>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/50">
                  CSV · XLSX
                </p>
              </>
            )}
          </div>
          <input
            id="file-input"
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={handleFileInput}
          />
          {fileError && (
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-loss">
              {fileError}
            </p>
          )}
          {xlsxAvailable === false && file?.name.endsWith(".xlsx") && (
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-loss">
              SheetJS (xlsx) is not installed. CSV uploads still work. Install `@types/xlsx` or upload a CSV.
            </p>
          )}
        </m.section>

        {/* Preview first 10 rows */}
        {sheet && (
          <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
            <div className="flex items-center justify-between gap-3">
              <MonoLabel>Preview</MonoLabel>
              <HudPill>first {Math.min(10, sheet.rows.length)} rows</HudPill>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full" role="table" aria-label="Preview">
                <thead>
                  <tr className="border-b border-hair">
                    <th className="px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                      #
                    </th>
                    {sheet.header.map((h, i) => (
                      <th key={i} className="px-3 py-2 text-left font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sheet.rows.slice(0, 10).map((row, i) => (
                    <tr key={i} className="border-b border-white/[0.06]">
                      <td className="px-3 py-2 text-right font-mono text-[10px] text-white/50">
                        {i + 1}
                      </td>
                      {row.map((cell, j) => (
                        <td key={j} className="px-3 py-2 truncate max-w-[160px] font-mono text-[11px] text-white/80">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {sheet.rows.length > 10 && (
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/50">
                + {sheet.rows.length - 10} more rows not shown
              </p>
            )}
          </m.section>
        )}

        {/* Mapping table */}
        {mapping.length > 0 && (
          <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
            <div className="flex items-center justify-between gap-3">
              <MonoLabel>Column mapping</MonoLabel>
              <HudPill>auto-matched</HudPill>
            </div>
            <p className="mt-1 font-sans text-sm text-white/75">
              Click a field to re-map it to a different column.
            </p>
            <div className="mt-3 space-y-2">
              {FIELDS.map((field) => {
                const col = mapping.find((m) => m.field === field);
                const confidence = col ? col.confidence : 0;
                const selectedIndex = col ? col.columnIndex : -1;
                return (
                  <div
                    key={field}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-white/10 bg-white/[0.02] px-3 py-2",
                      confidence < 0.35 ? "border-loss/30" : ""
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => selectedIndex >= 0 ? handleOverride(field, -1) : undefined}
                        className={cn(
                          "shrink-0 w-28 text-left font-mono text-[11px] uppercase tracking-[0.16em] text-white/80",
                          selectedIndex < 0 ? "text-loss" : "text-white"
                        )}
                        aria-label={`Select column for ${FIELD_LABELS[field]}`}
                      >
                        {FIELD_LABELS[field]}
                      </button>
                      {col && col.header && selectedIndex >= 0 && (
                        <span className="font-mono text-[11px] text-white/60 truncate max-w-[200px]">
                          → {col.header}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedIndex >= 0 && sheet && (
                        <button
                          type="button"
                          onClick={() => handleOverride(field, -1)}
                          className="inline-flex items-center gap-1 rounded-[2px] border border-white/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                          aria-label={`Clear mapping for ${FIELD_LABELS[field]}`}
                        >
                          Clear
                        </button>
                      )}
                      <span className={cn(
                        "font-mono text-[10px] uppercase tracking-[0.16em]",
                        confidence >= 0.7 ? "text-gain" : confidence >= 0.35 ? "text-warn" : "text-loss"
                      )}>
                        {confidence >= 0.35 ? `${Math.round(confidence * 100)}%` : "unmapped"}
                      </span>
                      {/* Column selector dropdown */}
                      <select
                        value={selectedIndex >= 0 ? String(selectedIndex) : ""}
                        onChange={(e) => {
                          const idx = Number(e.target.value);
                          if (Number.isFinite(idx) && idx >= 0) {
                            handleOverride(field, idx);
                          }
                        }}
                        className="h-7 w-24 rounded-[2px] border border-white/15 bg-ink-950 px-2 font-mono text-[10px] text-white outline-none focus-visible:ring-2 focus-visible:ring-sky-light"
                        aria-label={`Column for ${FIELD_LABELS[field]}`}
                      >
                        <option value="">pick…</option>
                        {sheet?.header.map((h, i) => (
                          <option key={i} value={String(i)}>
                            {i}: {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </m.section>
        )}

        {/* Validation errors */}
        {errors.length > 0 && (
          <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
            <div className="flex items-center justify-between gap-3">
              <MonoLabel>Validation errors</MonoLabel>
              <HudPill className="bg-loss/20 ring-1 ring-inset ring-white/10 text-loss">
                {errors.length} issue{errors.length === 1 ? "" : "s"}
              </HudPill>
            </div>
            <div className="mt-3 space-y-2 max-h-[200px] overflow-y-auto">
              {errors.slice(0, 30).map((err, i) => (
                <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-white/10 bg-white/[0.02] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-loss">
                      Row {err.rowIndex}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
                      {err.field === "row" ? "row" : FIELD_LABELS[err.field as Field] ?? String(err.field)}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-white/70 truncate">
                    {err.message}
                  </span>
                </div>
              ))}
              {errors.length > 30 && (
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/50">
                  + {errors.length - 30} more errors
                </p>
              )}
            </div>
          </m.section>
        )}

        {/* Analysis summary */}
        {analysis && (
          <m.section variants={safe(fadeUp)} initial="hidden" animate="show" className="card-surface">
            <div className="flex items-center justify-between gap-3">
              <MonoLabel>Analysis</MonoLabel>
              <HudPill>{validRowCount} valid · {invalidRowCount} invalid</HudPill>
            </div>
            <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
              <p className="font-sans text-[13px] leading-6 text-white/80">
                {analysis.summary}
              </p>
              <div className="grid grid-cols-2 gap-4">
                {analysis.topItems.length > 0 && (
                  <div>
                    <MonoLabel>Top items</MonoLabel>
                    <ul className="mt-1 space-y-1">
                      {analysis.topItems.map((item, i) => (
                        <li key={i} className="flex items-center justify-between gap-2 font-mono text-[11px] text-white/70">
                          <span className="truncate">{item.item}</span>
                          <span className="tabular-nums text-white/90">{formatINR(item.amountPaise)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {analysis.topCustomers.length > 0 && (
                  <div>
                    <MonoLabel>Top customers</MonoLabel>
                    <ul className="mt-1 space-y-1">
                      {analysis.topCustomers.map((c, i) => (
                        <li key={i} className="flex items-center justify-between gap-2 font-mono text-[11px] text-white/70">
                          <span className="truncate">{c.customer}</span>
                          <span className="tabular-nums text-white/90">{formatINR(c.amountPaise)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </m.section>
        )}

        {/* Export */}
        {sheet && mapping.length > 0 && validRowCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2">
              <MonoLabel>{validRowCount} rows ready to export</MonoLabel>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportWithSummary}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                {exporting ? "Exporting…" : "Export CSV + summary"}
              </button>
              <HudButton
                onClick={exportCSV}
                disabled={exporting}
                ariaLabel="Export cleaned data as CSV"
              >
                Export CSV
              </HudButton>
              {xlsxAvailable && (
                <HudButton
                  onClick={() => {
                    import("xlsx")
                      .then((XLSX) => {
                        const wb = XLSX.utils.book_new();
                        const headerRow = mapping.filter((m) => m.columnIndex >= 0).map((m) => sheet!.header[m.columnIndex]);
                        const rows = sheet!.rows
                          .filter((_, i) => !errors.some((e) => e.rowIndex === i + 1))
                          .map((row) => mapping.filter((m) => m.columnIndex >= 0).map((m) => row[m.columnIndex]));
                        const data = [headerRow, ...rows];
                        const ws = XLSX.utils.aoa_to_sheet(data);
                        XLSX.utils.book_append_sheet(wb, ws, "cleaned");
                        XLSX.writeFile(wb, `import_cleaned_${Date.now()}.xlsx`);
                      })
                      .catch(() => {});
                  }}
                  ariaLabel="Export as XLSX"
                >
                  Export XLSX
                </HudButton>
              )}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!sheet && (
          <m.div
            variants={safe(eventIn)}
            initial="hidden"
            animate="show"
            className="card-surface"
          >
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="font-sans text-sm text-white/75">
                No file loaded yet. Drop a CSV or Excel file above.
              </p>
            </div>
          </m.div>
        )}
      </Stagger>
    </Page>
  );
}
