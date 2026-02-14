import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Loader2,
    X,
} from 'lucide-react';
import { useState } from 'react';

interface ConfirmDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmLabel?: string;
    destructive?: boolean;
    processing?: boolean;
}

export function ConfirmDialog({
    open,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel = 'Confirm',
    destructive = false,
    processing = false,
}: ConfirmDialogProps) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
                className="fixed inset-0 bg-black/50"
                onClick={onClose}
            />
            <div className="relative z-10 w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
                <button
                    onClick={onClose}
                    className="absolute right-4 top-4 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                    <X className="h-4 w-4" />
                </button>

                <div className="flex items-start gap-3">
                    {destructive && (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10">
                            <AlertTriangle className="h-5 w-5 text-destructive" />
                        </div>
                    )}
                    <div className="flex-1">
                        <h3 className="text-base font-semibold text-foreground">
                            {title}
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {description}
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        disabled={processing}
                        className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        disabled={processing}
                        className={cn(
                            'flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-50',
                            destructive
                                ? 'bg-destructive hover:bg-destructive/90'
                                : 'bg-primary hover:bg-primary/90',
                        )}
                    >
                        {processing && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ---- Quick Delete Hook ----
export function useConfirmDelete(baseUrl: string) {
    const [deleteId, setDeleteId] = useState<number | string | null>(null);
    const [processing, setProcessing] = useState(false);

    const openDelete = (id: number | string) => setDeleteId(id);
    const closeDelete = () => setDeleteId(null);

    const confirmDelete = () => {
        if (deleteId === null) return;
        setProcessing(true);
        router.delete(`${baseUrl}/${deleteId}`, {
            onFinish: () => {
                setProcessing(false);
                setDeleteId(null);
            },
        });
    };

    return {
        deleteId,
        processing,
        openDelete,
        closeDelete,
        confirmDelete,
        isOpen: deleteId !== null,
    };
}
