import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { logout } from '@/routes';
import { router, useForm } from '@inertiajs/react';
import { AlertCircle, Loader2, LogOut } from 'lucide-react';
import { useCallback, useState } from 'react';

export interface LogoutConfirmationModalProps {
    open: boolean;
    onOpenChange: (isOpen: boolean) => void;
}

export function LogoutConfirmationModal({
    open,
    onOpenChange,
}: LogoutConfirmationModalProps) {
    const { post, processing } = useForm();

    const handleLogout = useCallback(() => {
        post(logout().url, {
            onFinish: () => {
                router.flushAll();
            },
        });
    }, [post]);

    const handleCancel = useCallback(() => {
        onOpenChange(false);
    }, [onOpenChange]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                {/* Header with icon */}
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-destructive/10">
                        <AlertCircle className="h-6 w-6 text-destructive" />
                    </div>
                    <div className="flex-1">
                        <DialogHeader>
                            <DialogTitle className="text-xl">
                                Log out of your account?
                            </DialogTitle>
                            <DialogDescription className="mt-2">
                                You'll be logged out from this device. You can sign in
                                again anytime to access your account and continue where
                                you left off.
                            </DialogDescription>
                        </DialogHeader>
                    </div>
                </div>

                {/* Footer with actions */}
                <DialogFooter className="mt-6 flex gap-3 sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancel}
                        disabled={processing}
                        className="sm:flex-1"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleLogout}
                        disabled={processing}
                        className="sm:flex-1"
                    >
                        {processing ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Logging out...
                            </>
                        ) : (
                            <>
                                <LogOut className="mr-2 h-4 w-4" />
                                Logout
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
