import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import AuthLayout from '@/layouts/auth-layout';
import { send } from '@/routes/verification';
import { Form, Head } from '@inertiajs/react';
import { AlertCircle, Clock } from 'lucide-react';

interface VerifyEmailExpiredProps {
    status?: string;
    error?: string;
}

export default function VerifyEmailExpired({
    status,
    error,
}: VerifyEmailExpiredProps) {
    return (
        <AuthLayout
            title="Verification link expired"
            description="The email verification link has expired or is invalid."
        >
            <Head title="Verification Link Expired" />

            <div className="flex flex-col items-center space-y-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/20">
                    <Clock className="h-8 w-8 text-amber-600 dark:text-amber-400" />
                </div>

                {error && (
                    <div className="flex items-center gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                <p className="text-center text-sm text-muted-foreground">
                    For your security, verification links expire after 60
                    minutes. Please request a new verification email below.
                </p>

                {status === 'verification-link-sent' && (
                    <div className="w-full rounded-lg border border-green-500/50 bg-green-500/10 p-3 text-center text-sm text-green-600 dark:text-green-400">
                        A new verification link has been sent to your email
                        address.
                    </div>
                )}

                <Form {...send.form()} className="w-full">
                    {({ processing }) => (
                        <Button
                            type="submit"
                            className="w-full"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Resend verification email
                        </Button>
                    )}
                </Form>
            </div>
        </AuthLayout>
    );
}
