import { AdminCard } from '@/components/admin';
import AdminLayout from '@/layouts/admin/admin-layout';
import type { SystemSettingEntry } from '@/types/admin';
import { useForm } from '@inertiajs/react';
import { Save, Settings } from 'lucide-react';
import { type FormEvent } from 'react';

interface SettingsIndexProps {
    settings: Record<string, SystemSettingEntry[]>;
}

export default function SettingsIndex({ settings }: SettingsIndexProps) {
    const flatValues: Record<string, string> = {};
    Object.values(settings)
        .flat()
        .forEach((s) => {
            flatValues[s.key] = s.value ?? '';
        });

    const { data, setData, put, processing } = useForm({
        settings: flatValues,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put('/admin/settings');
    };

    const updateSetting = (key: string, value: string) => {
        setData('settings', { ...data.settings, [key]: value });
    };

    return (
        <AdminLayout title="System Settings">
            <form onSubmit={submit} className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-foreground">
                            System Settings
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Configure application-wide settings.
                        </p>
                    </div>
                    <button
                        type="submit"
                        disabled={processing}
                        className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
                    >
                        <Save className="h-4 w-4" />
                        {processing ? 'Saving…' : 'Save All'}
                    </button>
                </div>

                {Object.entries(settings).map(([group, entries]) => (
                    <AdminCard key={group} title={formatGroupName(group)}>
                        <div className="space-y-4">
                            {entries.map((setting) => (
                                <div
                                    key={setting.key}
                                    className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-center"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-foreground">
                                            {formatSettingLabel(setting.key)}
                                        </p>
                                        {setting.description && (
                                            <p className="text-xs text-muted-foreground">
                                                {setting.description}
                                            </p>
                                        )}
                                    </div>
                                    <div className="sm:col-span-2">
                                        <SettingInput
                                            setting={setting}
                                            value={
                                                data.settings[setting.key] ?? ''
                                            }
                                            onChange={(val) =>
                                                updateSetting(setting.key, val)
                                            }
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </AdminCard>
                ))}

                {Object.keys(settings).length === 0 && (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16">
                        <Settings className="h-10 w-10 text-muted-foreground/40" />
                        <p className="mt-3 text-sm text-muted-foreground">
                            No settings configured yet.
                        </p>
                    </div>
                )}
            </form>
        </AdminLayout>
    );
}

function SettingInput({
    setting,
    value,
    onChange,
}: {
    setting: SystemSettingEntry;
    value: string;
    onChange: (val: string) => void;
}) {
    const baseClass =
        'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary/30';

    switch (setting.type) {
        case 'boolean':
            return (
                <label className="flex cursor-pointer items-center gap-3">
                    <div className="relative">
                        <input
                            type="checkbox"
                            checked={value === '1' || value === 'true'}
                            onChange={(e) =>
                                onChange(e.target.checked ? '1' : '0')
                            }
                            className="sr-only"
                        />
                        <div
                            className={`h-6 w-11 rounded-full transition-colors ${
                                value === '1' || value === 'true'
                                    ? 'bg-primary'
                                    : 'bg-border'
                            }`}
                        >
                            <div
                                className={`h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                                    value === '1' || value === 'true'
                                        ? 'translate-x-5'
                                        : 'translate-x-0.5'
                                } mt-0.5`}
                            />
                        </div>
                    </div>
                    <span className="text-sm text-foreground">
                        {value === '1' || value === 'true'
                            ? 'Enabled'
                            : 'Disabled'}
                    </span>
                </label>
            );
        case 'integer':
        case 'number':
            return (
                <input
                    type="number"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={baseClass}
                />
            );
        case 'text':
            return (
                <textarea
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    rows={3}
                    className={baseClass}
                />
            );
        case 'select':
            return (
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={baseClass}
                />
            );
        default:
            return (
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className={baseClass}
                />
            );
    }
}

function formatGroupName(group: string): string {
    return group
        .split(/[_-]/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}

function formatSettingLabel(key: string): string {
    const parts = key.split('.');
    const last = parts[parts.length - 1];
    return last
        .split(/[_-]/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}
