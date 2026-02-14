import { cn } from '@/lib/utils';
import { Head, useForm } from '@inertiajs/react';
import { Loader2, Lock, Shield } from 'lucide-react';
import { type FormEvent } from 'react';

export default function Reauthenticate() {
    const { data, setData, post, processing, errors } = useForm({
        password: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/admin/reauthenticate');
    };

    return (
        <>
            <Head title="Admin Re-authentication" />

            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <div className="w-full max-w-md">
                    <div className="rounded-2xl border border-border bg-card p-8 shadow-lg">
                        {/* Header */}
                        <div className="mb-8 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
                                <Shield className="h-7 w-7 text-primary" />
                            </div>
                            <h1 className="text-xl font-bold text-foreground">
                                Admin Panel Access
                            </h1>
                            <p className="mt-2 text-sm text-muted-foreground">
                                Please confirm your password to continue to the
                                admin panel.
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-1.5 block text-sm font-medium text-foreground"
                                >
                                    Password
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        id="password"
                                        type="password"
                                        value={data.password}
                                        onChange={(e) =>
                                            setData('password', e.target.value)
                                        }
                                        placeholder="Enter your password"
                                        className={cn(
                                            'h-10 w-full rounded-lg border bg-background pl-10 pr-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/30',
                                            errors.password
                                                ? 'border-destructive focus:border-destructive'
                                                : 'border-border focus:border-primary',
                                        )}
                                        autoFocus
                                        autoComplete="current-password"
                                    />
                                </div>
                                {errors.password && (
                                    <p className="mt-1.5 text-xs text-destructive">
                                        {errors.password}
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={processing || !data.password}
                                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                            >
                                {processing ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <Lock className="h-4 w-4" />
                                )}
                                {processing
                                    ? 'Verifying...'
                                    : 'Continue to Admin Panel'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}
