import { Button } from '@/components/ui/button';
import AuthLayout from '@/layouts/auth-layout';
import { home } from '@/routes';
import { Head, Link } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';

export default function VerifyEmailSuccess() {
    return (
        <AuthLayout
            title="Email verified!"
            description="Your email address has been successfully verified."
        >
            <Head title="Email Verified" />

            <div className="flex flex-col items-center space-y-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
                    <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
                </div>

                <p className="text-center text-sm text-muted-foreground">
                    Thank you for verifying your email address. You can now
                    access all features of the application.
                </p>

                <Link href={home()} className="w-full">
                    <Button className="w-full">Continue to Home</Button>
                </Link>
            </div>
        </AuthLayout>
    );
}
