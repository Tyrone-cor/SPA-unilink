import {
    shareExternal,
    shareToTimeline,
} from '@/actions/App/Http/Controllers/ShareController';
import { ShareToChatModal } from '@/components/feed/share-to-chat-modal';
import { SharedPostCard } from '@/components/feed/shared-post-card';
import type { FeedItem } from '@/components/feed/types';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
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
import { useForm } from '@inertiajs/react';
import {
    Building2,
    Facebook,
    Globe,
    Linkedin,
    Link as LinkIcon,
    Lock,
    MapPin,
    MessageCircle,
    Twitter,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';

interface PostAuthor {
    id: number;
    name: string;
    avatar?: string;
}

interface Organization {
    id: number;
    name: string;
    logo?: string;
}

interface Attachment {
    id: string;
    type: 'image' | 'file' | 'link';
    url: string;
    previewUrl?: string;
    name?: string;
}

interface PostData {
    id: number;
    uuid: string;
    originalPostUuid?: string; // For shared posts, this contains the original post's UUID
    title?: string;
    content?: string;
    user?: PostAuthor;
    organization?: Organization;
    attachments?: Attachment[];
    images?: string[];
}

interface ShareSuccessData {
    share: FeedItem;
    sharesCount: number;
    originalPostId: number;
}

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    post: PostData;
    onShareSuccess?: (data: ShareSuccessData) => void;
}

const VISIBILITY_OPTIONS = [
    {
        value: 'connections_only',
        label: 'Connections Only',
        icon: Users,
        description: 'Only people connected with you can see this post',
    },
    {
        value: 'public',
        label: 'Public',
        icon: Globe,
        description: 'Anyone on or off UniLink can see this post',
    },
    {
        value: 'same_school_only',
        label: 'Same school only',
        icon: Building2,
        description: 'Only people from your school can see this post',
    },
    {
        value: 'same_campus_only',
        label: 'Same campus only',
        icon: MapPin,
        description: 'Only people from your campus can see this post',
    },
    {
        value: 'private',
        label: 'Only Me / Private',
        icon: Lock,
        description: 'Only you can see this post',
    },
];

const PRIVACY_SCOPE_MAPPING: Record<string, string> = {
    public: 'public',
    connections_only: 'friends',
    same_school_only: 'custom',
    same_campus_only: 'custom',
    private: 'only_me',
};

export function ShareModal({
    isOpen,
    onClose,
    post,
    onShareSuccess,
}: ShareModalProps) {
    const [selectedVisibility, setSelectedVisibility] =
        useState('connections_only');
    const [isSharing, setIsSharing] = useState(false);
    const [showChatModal, setShowChatModal] = useState(false);

    const {
        data,
        setData,
        post: submitShare,
        processing,
        reset,
    } = useForm({
        message: '',
        visibility: 'connections_only',
        privacy_scope: 'friends',
    });

    const handleVisibilityChange = (value: string) => {
        setSelectedVisibility(value);
        setData({
            ...data,
            visibility: value,
            privacy_scope: PRIVACY_SCOPE_MAPPING[value] || 'public',
        });
    };

    const handleShareToTimeline = () => {
        setIsSharing(true);
        
        // Use the original post's UUID for shared posts, otherwise use the post's UUID
        const postUuid = post.originalPostUuid || post.uuid;

        fetch(shareToTimeline.url(postUuid), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN':
                    document
                        .querySelector('meta[name="csrf-token"]')
                        ?.getAttribute('content') || '',
            },
            body: JSON.stringify(data),
        })
            .then((res) => res.json())
            .then((result) => {
                if (result.success) {
                    // Pass the new share data to the callback for feed update
                    onShareSuccess?.({
                        share: result.share,
                        sharesCount: result.shares_count,
                        originalPostId: post.id,
                    });
                    reset();
                    onClose();
                } else {
                    alert(result.message || 'Failed to share post');
                }
            })
            .catch((error) => {
                console.error('Share error:', error);
                alert('Failed to share post. Please try again.');
            })
            .finally(() => {
                setIsSharing(false);
            });
    };

    const handleShareViaMessage = () => {
        // Open the share to chat modal
        setShowChatModal(true);
    };

    const handleChatShareSuccess = () => {
        // Chat shares don't add to the feed, just close the modal
        onClose();
    };

    const handleExternalShare = (
        platform: 'facebook' | 'twitter' | 'linkedin' | 'copy_link',
    ) => {
        // Use the original post's UUID for shared posts, otherwise use the post's UUID
        const postUuid = post.originalPostUuid || post.uuid;
        const postUrl = `${window.location.origin}/posts/${postUuid}`;

        // Open share window
        if (platform === 'facebook') {
            window.open(
                `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}`,
                '_blank',
                'width=600,height=400',
            );
        } else if (platform === 'twitter') {
            const text = post.title || 'Check out this post on UniLink!';
            window.open(
                `https://twitter.com/intent/tweet?url=${encodeURIComponent(postUrl)}&text=${encodeURIComponent(text)}`,
                '_blank',
                'width=600,height=400',
            );
        } else if (platform === 'linkedin') {
            window.open(
                `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`,
                '_blank',
                'width=600,height=400',
            );
        } else if (platform === 'copy_link') {
            navigator.clipboard.writeText(postUrl).then(() => {
                alert('Link copied to clipboard!');
            });
        }

        // Record the external share (doesn't add to feed, just increments count)
        // Use the original post's UUID for shared posts, otherwise use the post's UUID
        const postUuidForTracking = post.originalPostUuid || post.uuid;
        fetch(shareExternal.url(postUuidForTracking), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN':
                    document
                        .querySelector('meta[name="csrf-token"]')
                        ?.getAttribute('content') || '',
            },
            body: JSON.stringify({ platform }),
        })
            .then((res) => res.json())
            .then((result) => {
                // External shares don't add to feed, but we could update the share count
                // For now, we don't need to do anything special
            });
    };

    const selectedOption = VISIBILITY_OPTIONS.find(
        (opt) => opt.value === selectedVisibility,
    );

    // Prepare attachments for SharedPostCard
    const postAttachments: Attachment[] = [];
    if (post.images && post.images.length > 0) {
        post.images.forEach((img, index) => {
            postAttachments.push({
                id: `img-${index}`,
                type: 'image',
                url: img,
            });
        });
    }
    if (post.attachments) {
        post.attachments.forEach((att) => {
            postAttachments.push(att);
        });
    }

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="bg-background sm:max-w-md">
                    <DialogHeader className="flex flex-row items-center justify-between">
                        <DialogTitle>Share Post</DialogTitle>
                        <button
                            onClick={onClose}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                            aria-label="Close modal"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </DialogHeader>
                    {/* Post Preview using SharedPostCard */}
                    <SharedPostCard
                        cardId={`share-modal-${post.id}`}
                        author={
                            post.organization
                                ? {
                                      name: post.organization.name,
                                      avatar: post.organization.logo,
                                  }
                                : post.user
                                  ? {
                                        name: post.user.name,
                                        avatar: post.user.avatar,
                                    }
                                  : undefined
                        }
                        body={post.content || post.title}
                        attachments={postAttachments}
                        className="mb-4"
                    />

                    {/* Share Options */}
                    <div className="space-y-3">
                        {/* Share via Message Button */}
                        <Button
                            variant="outline"
                            onClick={handleShareViaMessage}
                            className="flex w-full items-center justify-center space-x-2"
                        >
                            <MessageCircle className="h-5 w-5" />
                            <span>Share via Message</span>
                        </Button>

                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <span className="w-full border-t" />
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                                <span className="bg-background px-2 text-muted-foreground">
                                    Or share externally
                                </span>
                            </div>
                        </div>

                        {/* Social Media Sharing */}
                        <div className="grid grid-cols-2 gap-3">
                            <Button
                                variant="outline"
                                onClick={() => handleExternalShare('facebook')}
                                className="flex items-center justify-center space-x-2"
                            >
                                <Facebook className="h-5 w-5 text-blue-600" />
                                <span className="text-sm">Facebook</span>
                            </Button>

                            <Button
                                variant="outline"
                                onClick={() => handleExternalShare('twitter')}
                                className="flex items-center justify-center space-x-2"
                            >
                                <Twitter className="h-5 w-5 text-blue-400" />
                                <span className="text-sm">Twitter</span>
                            </Button>

                            <Button
                                variant="outline"
                                onClick={() => handleExternalShare('linkedin')}
                                className="flex items-center justify-center space-x-2"
                            >
                                <Linkedin className="h-5 w-5 text-blue-700" />
                                <span className="text-sm">LinkedIn</span>
                            </Button>

                            <Button
                                variant="outline"
                                onClick={() => handleExternalShare('copy_link')}
                                className="flex items-center justify-center space-x-2"
                            >
                                <LinkIcon className="h-5 w-5" />
                                <span className="text-sm">Copy Link</span>
                            </Button>
                        </div>

                        {/* Internal Share (within platform) */}
                        <div className="border-t pt-3">
                            <div className="space-y-3">
                                {/* Visibility Selector */}
                                <div>
                                    <label className="mb-2 block text-sm font-medium">
                                        Who can see this?
                                    </label>
                                    <Select
                                        value={selectedVisibility}
                                        onValueChange={handleVisibilityChange}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select visibility" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {VISIBILITY_OPTIONS.map(
                                                (option) => (
                                                    <SelectItem
                                                        key={option.value}
                                                        value={option.value}
                                                    >
                                                        <div className="flex items-center space-x-2">
                                                            <option.icon className="h-4 w-4" />
                                                            <span>
                                                                {option.label}
                                                            </span>
                                                        </div>
                                                    </SelectItem>
                                                ),
                                            )}
                                        </SelectContent>
                                    </Select>
                                    {selectedOption && (
                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {selectedOption.description}
                                        </p>
                                    )}
                                </div>

                                {/* Message */}
                                <Textarea
                                    placeholder="Add a message (optional)..."
                                    rows={2}
                                    value={data.message}
                                    onChange={(e) =>
                                        setData('message', e.target.value)
                                    }
                                    className="resize-none"
                                />

                                <Button
                                    onClick={handleShareToTimeline}
                                    disabled={isSharing}
                                    className="w-full"
                                >
                                    {isSharing
                                        ? 'Sharing...'
                                        : 'Share to Your Timeline'}
                                </Button>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Share to Chat Modal - moved outside Dialog to prevent nesting issues */}
            <ShareToChatModal
                isOpen={showChatModal}
                onClose={() => setShowChatModal(false)}
                post={post}
                onShareSuccess={handleChatShareSuccess}
            />
        </>
    );
}
