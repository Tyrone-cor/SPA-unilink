import { cn } from '@/lib/utils';
import {
    Download,
    FileSpreadsheet,
    FileText,
    FileType,
    Loader2,
    X,
} from 'lucide-react';
import { useState } from 'react';

type ExportFormat = 'xlsx' | 'csv' | 'pdf';
type ExportDataType = 'all' | 'registrations' | 'content' | 'departments';

interface ExportModalProps {
    open: boolean;
    onClose: () => void;
    days: number;
}

const formatOptions: {
    value: ExportFormat;
    label: string;
    description: string;
    icon: React.ElementType;
}[] = [
    {
        value: 'xlsx',
        label: 'Excel (.xlsx)',
        description: 'Formatted spreadsheet with headers, styling, and totals',
        icon: FileSpreadsheet,
    },
    {
        value: 'csv',
        label: 'CSV (.csv)',
        description: 'Simple comma-separated values for data import',
        icon: FileText,
    },
    {
        value: 'pdf',
        label: 'PDF (.pdf)',
        description: 'Professional report with charts and visual summaries',
        icon: FileType,
    },
];

const dayPresets = [
    { value: 7, label: '7 days' },
    { value: 14, label: '14 days' },
    { value: 30, label: '30 days' },
    { value: 60, label: '60 days' },
    { value: 90, label: '90 days' },
];

const dataTypeOptions: { value: ExportDataType; label: string }[] = [
    { value: 'all', label: 'All Data' },
    { value: 'registrations', label: 'User Registrations' },
    { value: 'content', label: 'Content Activity' },
    { value: 'departments', label: 'Top Departments' },
];

export function ExportModal({ open, onClose, days }: ExportModalProps) {
    const [format, setFormat] = useState<ExportFormat>('xlsx');
    const [selectedDays, setSelectedDays] = useState(days);
    const [dataType, setDataType] = useState<ExportDataType>('all');
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleExport = async () => {
        setExporting(true);
        setError(null);

        try {
            const params = new URLSearchParams({
                format,
                days: String(selectedDays),
                type: dataType,
            });

            const response = await fetch(
                `/admin/analytics/export?${params.toString()}`,
                {
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                },
            );

            if (!response.ok) {
                throw new Error(
                    response.status === 422
                        ? 'Invalid export parameters'
                        : 'Export failed. Please try again.',
                );
            }

            // Get filename from Content-Disposition header or generate one
            const contentDisposition = response.headers.get(
                'Content-Disposition',
            );
            let filename = `analytics-export.${format}`;
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?([^";\n]+)"?/);
                if (match) {
                    filename = match[1];
                }
            }

            // Create a blob and trigger download
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            onClose();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'An unexpected error occurred',
            );
        } finally {
            setExporting(false);
        }
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/50" onClick={onClose} />
            <div className="relative z-10 w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute right-4 top-4 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                    <X className="h-4 w-4" />
                </button>

                {/* Header */}
                <div className="flex items-center gap-3 mb-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <Download className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-foreground">
                            Export Analytics
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            Choose format and options for your report
                        </p>
                    </div>
                </div>

                {/* Format Selection */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-foreground">
                        Export Format
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        {formatOptions.map((opt) => {
                            const Icon = opt.icon;
                            return (
                                <button
                                    key={opt.value}
                                    onClick={() => setFormat(opt.value)}
                                    className={cn(
                                        'flex flex-col items-center gap-1.5 rounded-lg border-2 px-3 py-3 text-center transition-all',
                                        format === opt.value
                                            ? 'border-primary bg-primary/5 text-foreground'
                                            : 'border-border text-muted-foreground hover:border-primary/30 hover:bg-accent',
                                    )}
                                >
                                    <Icon
                                        className={cn(
                                            'h-5 w-5',
                                            format === opt.value
                                                ? 'text-primary'
                                                : '',
                                        )}
                                    />
                                    <span className="text-xs font-medium">
                                        {opt.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                        {
                            formatOptions.find((o) => o.value === format)
                                ?.description
                        }
                    </p>
                </div>

                {/* Date Range */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-foreground">
                        Date Range
                    </label>
                    <div className="flex flex-wrap gap-2">
                        {dayPresets.map((preset) => (
                            <button
                                key={preset.value}
                                onClick={() => setSelectedDays(preset.value)}
                                className={cn(
                                    'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                                    selectedDays === preset.value
                                        ? 'border-primary bg-primary text-white'
                                        : 'border-border text-muted-foreground hover:bg-accent',
                                )}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Data Type */}
                <div className="mb-5">
                    <label className="mb-2 block text-sm font-medium text-foreground">
                        Data to Include
                    </label>
                    <select
                        value={dataType}
                        onChange={(e) =>
                            setDataType(e.target.value as ExportDataType)
                        }
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    >
                        {dataTypeOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Error */}
                {error && (
                    <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {error}
                    </div>
                )}

                {/* Actions */}
                <div className="flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        disabled={exporting}
                        className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleExport}
                        disabled={exporting}
                        className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                    >
                        {exporting ? (
                            <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Generating…
                            </>
                        ) : (
                            <>
                                <Download className="h-3.5 w-3.5" />
                                Export
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
