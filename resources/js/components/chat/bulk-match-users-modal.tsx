import { bulkMatchUsers } from '@/actions/App/Http/Controllers/ChatController';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
    type BulkIncompleteUser,
    type BulkMatchedUser,
    type BulkMatchUsersResponse,
} from '@/types/chat';
import {
    AlertCircle,
    CheckCircle2,
    ClipboardPaste,
    Loader2,
    UserX,
    XCircle,
} from 'lucide-react';
import * as React from 'react';

const DEFAULT_AVATAR = '/default-avatar.svg';

interface BulkMatchUsersModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onUsersSelected: (users: BulkMatchedUser[]) => void;
    existingMemberIds?: number[];
}

export function BulkMatchUsersModal({
    open,
    onOpenChange,
    onUsersSelected,
    existingMemberIds = [],
}: BulkMatchUsersModalProps) {
    const [input, setInput] = React.useState('');
    const [isMatching, setIsMatching] = React.useState(false);
    const [matchResult, setMatchResult] = React.useState<BulkMatchUsersResponse | null>(null);
    const [selectedUsers, setSelectedUsers] = React.useState<number[]>([]);
    const [step, setStep] = React.useState<'input' | 'results'>('input');

    const handleMatch = async () => {
        if (!input.trim()) return;

        setIsMatching(true);
        try {
            const response = await fetch(bulkMatchUsers().url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent(
                        document.cookie
                            .split('; ')
                            .find((row) => row.startsWith('XSRF-TOKEN='))
                            ?.split('=')[1] || '',
                    ),
                },
                body: JSON.stringify({ input: input.trim() }),
                credentials: 'same-origin',
            });

            if (!response.ok) {
                throw new Error('Failed to match users');
            }

            const data: BulkMatchUsersResponse = await response.json();
            setMatchResult(data);

            // Filter out users who are already members
            const eligibleUsers = data.matched.filter(
                (user) => !existingMemberIds.includes(user.id),
            );

            // Auto-select all eligible matched users
            setSelectedUsers(eligibleUsers.map((user) => user.id));
            setStep('results');
        } catch (err) {
            console.error('Error matching users:', err);
        } finally {
            setIsMatching(false);
        }
    };

    const handleClose = () => {
        onOpenChange(false);
        // Reset state after animation
        setTimeout(() => {
            setInput('');
            setMatchResult(null);
            setSelectedUsers([]);
            setStep('input');
        }, 200);
    };

    const handleConfirm = () => {
        if (matchResult && selectedUsers.length > 0) {
            const usersToAdd = matchResult.matched.filter(
                (user) =>
                    selectedUsers.includes(user.id) &&
                    !existingMemberIds.includes(user.id),
            );
            onUsersSelected(usersToAdd);
            handleClose();
        }
    };

    const toggleUser = (userId: number) => {
        setSelectedUsers((prev) =>
            prev.includes(userId)
                ? prev.filter((id) => id !== userId)
                : [...prev, userId],
        );
    };

    const handleBack = () => {
        setStep('input');
        setMatchResult(null);
        setSelectedUsers([]);
    };

    // Filter out already existing members from matched results
    const eligibleMatched = React.useMemo(() => {
        if (!matchResult) return [];
        return matchResult.matched.filter(
            (user) => !existingMemberIds.includes(user.id),
        );
    }, [matchResult, existingMemberIds]);

    const alreadyMembers = React.useMemo(() => {
        if (!matchResult) return [];
        return matchResult.matched.filter((user) =>
            existingMemberIds.includes(user.id),
        );
    }, [matchResult, existingMemberIds]);

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="bg-background sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ClipboardPaste className="!h-5 !w-5" />
                        {step === 'input'
                            ? 'Paste Names or Emails'
                            : 'Matching Results'}
                    </DialogTitle>
                    <DialogDescription>
                        {step === 'input'
                            ? 'Paste a list of names or institutional email addresses, one per line or comma-separated. Only users with complete profiles will be eligible.'
                            : 'Review the matching results below and select users to add.'}
                    </DialogDescription>
                </DialogHeader>

                {step === 'input' ? (
                    <div className="space-y-4">
                        <Textarea
                            placeholder={`Example:\njohn.doe@school.edu\nJane Smith\njohn@example.edu, mary@example.edu`}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            rows={8}
                            className="resize-none font-mono text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                            You can paste multiple entries separated by new
                            lines or commas. Email addresses are matched
                            exactly, while names are matched case-insensitively.
                        </p>
                    </div>
                ) : matchResult ? (
                    <div className="max-h-[400px] space-y-4 overflow-y-auto pr-1">
                        {/* Successfully matched users */}
                        {eligibleMatched.length > 0 && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-green-600 dark:text-green-400">
                                    <CheckCircle2 className="!h-4 !w-4" />
                                    <span>
                                        Matched ({eligibleMatched.length})
                                    </span>
                                </div>
                                <div className="space-y-1 rounded-lg border bg-green-50/50 p-2 dark:bg-green-950/20">
                                    {eligibleMatched.map((user) => (
                                        <label
                                            key={user.id}
                                            className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-green-100/50 dark:hover:bg-green-900/20"
                                        >
                                            <Checkbox
                                                checked={selectedUsers.includes(
                                                    user.id,
                                                )}
                                                onCheckedChange={() =>
                                                    toggleUser(user.id)
                                                }
                                            />
                                            <Avatar className="!h-8 !w-8">
                                                <AvatarImage
                                                    src={
                                                        user.avatar_url ||
                                                        DEFAULT_AVATAR
                                                    }
                                                    alt={user.name}
                                                />
                                                <AvatarFallback>
                                                    <img
                                                        src={DEFAULT_AVATAR}
                                                        alt={user.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <p className="truncate text-sm font-medium">
                                                    {user.name}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {user.email}
                                                </p>
                                            </div>
                                            <span className="shrink-0 text-xs text-green-600 dark:text-green-400">
                                                via {user.matched_by}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Already members */}
                        {alreadyMembers.length > 0 && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400">
                                    <CheckCircle2 className="!h-4 !w-4" />
                                    <span>
                                        Already Members ({alreadyMembers.length})
                                    </span>
                                </div>
                                <div className="space-y-1 rounded-lg border bg-blue-50/50 p-2 dark:bg-blue-950/20">
                                    {alreadyMembers.map((user) => (
                                        <div
                                            key={user.id}
                                            className="flex items-center gap-3 rounded-lg p-2 opacity-60"
                                        >
                                            <Avatar className="!h-8 !w-8">
                                                <AvatarImage
                                                    src={
                                                        user.avatar_url ||
                                                        DEFAULT_AVATAR
                                                    }
                                                    alt={user.name}
                                                />
                                                <AvatarFallback>
                                                    <img
                                                        src={DEFAULT_AVATAR}
                                                        alt={user.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <p className="truncate text-sm font-medium">
                                                    {user.name}
                                                </p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    Already in group
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Incomplete profiles */}
                        {matchResult.incomplete_profile.length > 0 && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-yellow-600 dark:text-yellow-400">
                                    <AlertCircle className="!h-4 !w-4" />
                                    <span>
                                        Incomplete Profiles (
                                        {matchResult.incomplete_profile.length})
                                    </span>
                                </div>
                                <div className="space-y-1 rounded-lg border bg-yellow-50/50 p-2 dark:bg-yellow-950/20">
                                    {matchResult.incomplete_profile.map(
                                        (item: BulkIncompleteUser) => (
                                            <div
                                                key={item.user.id}
                                                className="flex items-center gap-3 rounded-lg p-2"
                                            >
                                                <UserX className="!h-6 !w-6 text-yellow-600 dark:text-yellow-400" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="truncate text-sm font-medium">
                                                        {item.user.name}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        Missing:{' '}
                                                        {item.missing_fields.join(
                                                            ', ',
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        ),
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Not found */}
                        {matchResult.not_found.length > 0 && (
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-red-600 dark:text-red-400">
                                    <XCircle className="!h-4 !w-4" />
                                    <span>
                                        Not Found ({matchResult.not_found.length}
                                        )
                                    </span>
                                </div>
                                <div className="rounded-lg border bg-red-50/50 p-3 dark:bg-red-950/20">
                                    <ul className="space-y-1 text-sm text-muted-foreground">
                                        {matchResult.not_found.map(
                                            (entry, index) => (
                                                <li
                                                    key={index}
                                                    className="truncate"
                                                >
                                                    • {entry}
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {/* No results at all */}
                        {eligibleMatched.length === 0 &&
                            alreadyMembers.length === 0 &&
                            matchResult.incomplete_profile.length === 0 &&
                            matchResult.not_found.length === 0 && (
                                <div className="py-8 text-center text-muted-foreground">
                                    No matching results found.
                                </div>
                            )}
                    </div>
                ) : null}

                <DialogFooter className="gap-2">
                    {step === 'results' && (
                        <Button
                            variant="outline"
                            onClick={handleBack}
                            className="mr-auto"
                        >
                            Back
                        </Button>
                    )}
                    <Button variant="outline" onClick={handleClose}>
                        Cancel
                    </Button>
                    {step === 'input' ? (
                        <Button
                            onClick={handleMatch}
                            disabled={!input.trim() || isMatching}
                        >
                            {isMatching ? (
                                <>
                                    <Loader2 className="mr-2 !h-4 !w-4 animate-spin" />
                                    Matching...
                                </>
                            ) : (
                                'Match Users'
                            )}
                        </Button>
                    ) : (
                        <Button
                            onClick={handleConfirm}
                            disabled={selectedUsers.length === 0}
                        >
                            Add Selected ({selectedUsers.length})
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
