import { ScholarshipSharePostCard } from '@/components/feed/scholarship-share-post-card';
import { SharedPostCard } from '@/components/feed/shared-post-card';
import type { NormalizedFeedItem } from '@/components/feed/types';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Building2, Globe, Lock, MapPin, Users } from 'lucide-react';
import { useState } from 'react';

interface EditShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    share: NormalizedFeedItem;
    onShareUpdated?: (updatedShare: {
        id: string;
        message: string;
        visibility: string;
    }) => void;
}

const VISIBILITY_OPTIONS = [
    {
        value: 'connections_only',
        label: 'Connections Only',
        icon: Users,
        description: 'Only people connected with you can see this',
    },
    {
        value: 'public',
        label: 'Public',
        icon: Globe,
        description: 'Anyone on or off UniLink can see this',
    },
    {
        value: 'same_school_only',
        label: 'Same school only',
        icon: Building2,
        description: 'Only people from your school can see this',
    },
    {
        value: 'same_campus_only',
        label: 'Same campus only',
        icon: MapPin,
        description: 'Only people from your campus can see this',
    },
    {
        value: 'private',
        label: 'Only Me / Private',
        icon: Lock,
        description: 'Only you can see this',
    },
];

const PRIVACY_SCOPE_MAPPING: Record<string, string> = {
    public: 'public',
    connections_only: 'friends',
    same_school_only: 'custom',
    same_campus_only: 'custom',
    private: 'only_me',
};

export function EditShareModal({
    isOpen,
    onClose,
    share,
    onShareUpdated,
}: EditShareModalProps) {
    const shareId = share.id.replace(/^share_/, '');
    const [message, setMessage] = useState(share.body || '');
    const [visibility, setVisibility] = useState(
        share.visibility || 'connections_only',
    );
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        setIsSaving(true);

        try {
            const response = await fetch(`/shares/${shareId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    message,
                    visibility,
                    privacy_scope:
                        PRIVACY_SCOPE_MAPPING[visibility] || 'friends',
                }),
            });

            const result = await response.json();

            if (result.success) {
                onShareUpdated?.({
                    id: share.id,
                    message,
                    visibility: result.share?.visibility || visibility,
                });
                onClose();
            } else {
                alert(result.message || 'Failed to update share');
            }
        } catch (error) {
            console.error('Update share error:', error);
            alert('Failed to update share. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    const selectedOption = VISIBILITY_OPTIONS.find(
        (opt) => opt.value === visibility,
    );

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit Share</DialogTitle>
                    <DialogDescription>
                        Update your message or change who can see this share.
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-4 space-y-4">
                    {/* Visibility Selector */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-foreground">
                            Who can see this?
                        </label>
                        <Select
                            value={visibility}
                            onValueChange={setVisibility}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue>
                                    {selectedOption && (
                                        <div className="flex items-center gap-2">
                                            <selectedOption.icon className="h-4 w-4" />
                                            <span>{selectedOption.label}</span>
                                        </div>
                                    )}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {VISIBILITY_OPTIONS.map((option) => (
                                    <SelectItem
                                        key={option.value}
                                        value={option.value}
                                    >
                                        <div className="flex items-center gap-2">
                                            <option.icon className="h-4 w-4" />
                                            <div>
                                                <p className="font-medium">
                                                    {option.label}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {option.description}
                                                </p>
                                            </div>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Message Input */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-foreground">
                            Your message (optional)
                        </label>
                        <Textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Add a message about this share..."
                            className="min-h-[80px] resize-none"
                            maxLength={500}
                        />
                        <p className="mt-1 text-right text-xs text-muted-foreground">
                            {message.length}/500
                        </p>
                    </div>

                    {/* Preview of the shared post */}
                    {share.share && (
                        <div>
                            <label className="mb-2 block text-sm font-medium text-foreground">
                                Shared {share.share.isScholarship ? 'scholarship' : 'post'} preview
                            </label>
                            {share.share.isScholarship ? (
                                <ScholarshipSharePostCard
                                    cardId={`edit-share-modal-${share.id}`}
                                    author={share.share.author}
                                    secondaryAuthor={share.share.secondaryAuthor}
                                    origin={share.share.origin}
                                    title={share.share.title}
                                    body={share.share.body}
                                    attachments={share.share.attachments}
                                    publishedAt={share.share.publishedAt}
                                    isDeleted={share.share.isDeleted}
                                    scholarship={share.share.scholarship}
                                    compact
                                />
                            ) : (
                                <SharedPostCard
                                    cardId={`edit-share-modal-${share.id}`}
                                    author={share.share.author}
                                    secondaryAuthor={share.share.secondaryAuthor}
                                    origin={share.share.origin}
                                    title={share.share.title}
                                    body={share.share.body}
                                    attachments={share.share.attachments}
                                    publishedAt={share.share.publishedAt}
                                    isDeleted={share.share.isDeleted}
                                    compact
                                />
                            )}
                        </div>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="mt-6 flex justify-end gap-2">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={isSaving}
                    >
                        Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
