import { useForm, usePage } from '@inertiajs/react';
import { AtSign, Check, Loader2, Sparkles, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type SharedData } from '@/types';

interface UsernameValidation {
    available: boolean;
    errors: string[];
}

interface SuggestionsResponse {
    suggestions: string[];
}

export function UsernameConfirmationModal() {
    const { auth, showUsernameConfirmation } = usePage<SharedData>().props;
    const [isOpen, setIsOpen] = useState(false);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [isCheckingUsername, setIsCheckingUsername] = useState(false);
    const [usernameStatus, setUsernameStatus] = useState<
        'idle' | 'checking' | 'available' | 'unavailable'
    >('idle');
    const [validationErrors, setValidationErrors] = useState<string[]>([]);

    const { data, setData, post, processing, errors, reset } = useForm({
        username: auth.user?.username || '',
    });

    // Show modal if user hasn't confirmed username
    useEffect(() => {
        if (showUsernameConfirmation && auth.user && !auth.user.username_confirmed) {
            setIsOpen(true);
            // Fetch suggestions when modal opens
            fetchSuggestions();
        }
    }, [showUsernameConfirmation, auth.user]);

    // Fetch username suggestions
    const fetchSuggestions = async () => {
        try {
            const response = await fetch('/api/username/suggestions');
            const result: SuggestionsResponse = await response.json();
            setSuggestions(result.suggestions || []);
        } catch (error) {
            console.error('Failed to fetch suggestions:', error);
        }
    };

    // Debounced username availability check
    const checkUsernameAvailability = useCallback(
        async (username: string) => {
            if (username.length < 3) {
                setUsernameStatus('idle');
                setValidationErrors([]);
                return;
            }

            setIsCheckingUsername(true);
            setUsernameStatus('checking');

            try {
                const response = await fetch(
                    `/api/username/check?username=${encodeURIComponent(username)}`
                );
                const result: UsernameValidation = await response.json();

                setUsernameStatus(result.available ? 'available' : 'unavailable');
                setValidationErrors(result.errors || []);
            } catch (error) {
                console.error('Failed to check username:', error);
                setUsernameStatus('idle');
            } finally {
                setIsCheckingUsername(false);
            }
        },
        []
    );

    // Debounce effect for username validation
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (data.username) {
                checkUsernameAvailability(data.username);
            }
        }, 400);

        return () => clearTimeout(timeoutId);
    }, [data.username, checkUsernameAvailability]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (usernameStatus !== 'available') {
            return;
        }

        post('/username/confirm', {
            preserveScroll: true,
            onSuccess: () => {
                setIsOpen(false);
                reset();
            },
        });
    };

    const selectSuggestion = (username: string) => {
        setData('username', username);
    };

    const getStatusIcon = () => {
        switch (usernameStatus) {
            case 'checking':
                return (
                    <Loader2 className="size-4 animate-spin text-muted-foreground" />
                );
            case 'available':
                return <Check className="size-4 text-green-500" />;
            case 'unavailable':
                return <X className="size-4 text-red-500" />;
            default:
                return null;
        }
    };

    if (!auth.user) {
        return null;
    }

    return (
        <Dialog open={isOpen} onOpenChange={() => {}}>
            <DialogContent
                className="sm:max-w-md"
                onPointerDownOutside={(e) => e.preventDefault()}
                onEscapeKeyDown={(e) => e.preventDefault()}
            >
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Sparkles className="size-5 text-primary" />
                        Choose Your Username
                    </DialogTitle>
                    <DialogDescription>
                        Your username is how others will find and mention you on
                        Unilink. Choose something memorable!
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="username">Username</Label>
                        <div className="relative">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                <AtSign className="size-4" />
                            </span>
                            <Input
                                id="username"
                                type="text"
                                value={data.username}
                                onChange={(e) =>
                                    setData(
                                        'username',
                                        e.target.value.toLowerCase()
                                    )
                                }
                                className="pl-9 pr-10"
                                placeholder="your.username"
                                autoComplete="off"
                                autoFocus
                            />
                            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                                {getStatusIcon()}
                            </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            3-30 characters. Letters, numbers, dots, and underscores
                            only.
                        </p>
                        {validationErrors.length > 0 && (
                            <div className="space-y-1">
                                {validationErrors.map((error, index) => (
                                    <InputError key={index} message={error} />
                                ))}
                            </div>
                        )}
                        <InputError message={errors.username} />
                    </div>

                    {suggestions.length > 0 && (
                        <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">
                                Suggestions
                            </Label>
                            <div className="flex flex-wrap gap-2">
                                {suggestions.map((suggestion) => (
                                    <button
                                        key={suggestion}
                                        type="button"
                                        onClick={() =>
                                            selectSuggestion(suggestion)
                                        }
                                        className={`rounded-full border px-3 py-1 text-xs transition-colors hover:bg-accent ${
                                            data.username === suggestion
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-border'
                                        }`}
                                    >
                                        @{suggestion}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs text-muted-foreground">
                            <strong className="text-foreground">
                                Your profile URL will be:
                            </strong>
                        </p>
                        <p className="mt-1 truncate font-mono text-sm text-primary">
                            {window.location.origin}/@
                            {data.username || 'username'}
                        </p>
                    </div>

                    <DialogFooter>
                        <Button
                            type="submit"
                            disabled={
                                processing ||
                                usernameStatus !== 'available' ||
                                isCheckingUsername
                            }
                            className="w-full"
                        >
                            {processing ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    Confirming...
                                </>
                            ) : (
                                <>
                                    <Check className="size-4" />
                                    Confirm Username
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
