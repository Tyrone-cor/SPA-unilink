import {
    shareExternal,
    shareToTimeline,
} from '@/actions/App/Http/Controllers/ShareController';
import { ScholarshipSharePostCard } from '@/components/feed/scholarship-share-post-card';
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
    kind?: 'post' | 'share' | 'scholarship'; // Type of the item being shared
    scholarshipSlug?: string; // Slug for scholarship items
    title?: string;
    content?: string;
    user?: PostAuthor;
    organization?: Organization;
    group?: {
        id: number;
        name: string;
        logo?: string;
    };
    attachments?: Attachment[];
    images?: string[];
    /** Scholarship-specific data when sharing a scholarship */
    scholarship?: {
        slug: string;
        provider?: string;
        amount?: number | null;
        deadline?: string;
        applicationUrl?: string | null;
    };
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
        
        // Determine the correct identifier and endpoint based on item type
        let postIdentifier: string;
        let endpoint: string;
        
        if (post.kind === 'scholarship') {
            // For scholarships, use the slug and scholarship endpoint
            postIdentifier = post.scholarshipSlug || post.scholarship?.slug || '';
            endpoint = `/scholarships/${postIdentifier}/share/timeline`;
        } else {
            // For posts/shares, use the UUID (original post UUID for shares, otherwise post UUID)
            postIdentifier = post.originalPostUuid || post.uuid || '';
            endpoint = `/posts/${postIdentifier}/share/timeline`;
        }

        // Validate that we have a valid identifier
        if (!postIdentifier) {
            console.error('Share error: No valid identifier found', { post });
            alert('Cannot share this item. Missing required identifier.');
            setIsSharing(false);
            return;
        }

        fetch(endpoint, {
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
        // Generate the correct URL based on item type
        let postUrl: string;
        if (post.kind === 'scholarship' && post.scholarshipSlug) {
            postUrl = `${window.location.origin}/scholarships/${post.scholarshipSlug}`;
        } else if (post.kind === 'share' && post.uuid) {
            // For shares, use the share show page with UUID
            postUrl = `${window.location.origin}/shares/${post.uuid}`;
        } else {
            // Use the original post's UUID for shared posts, otherwise use the post's UUID
            const postUuid = post.originalPostUuid || post.uuid;
            postUrl = `${window.location.origin}/posts/${postUuid}`;
        }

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

        // Note: We don't record external shares since we can't verify if the user
        // actually completed the share action on the external platform.
        // External shares are for sharing outside UniLink and should not create
        // internal share records that appear in feeds.
    };

    const selectedOption = VISIBILITY_OPTIONS.find(
        (opt) => opt.value === selectedVisibility,
    );

    // Prepare attachments for SharedPostCard
    // Priority: use post.attachments if available (already normalized), otherwise convert raw images
    const postAttachments: Attachment[] = [];
    if (post.attachments && post.attachments.length > 0) {
        // Use existing attachments - they already have proper URLs and IDs
        post.attachments.forEach((att, index) => {
            postAttachments.push({
                ...att,
                // Ensure unique ID by prefixing with 'att-' and index
                id: `att-${index}-${att.id}`,
            });
        });
    } else if (post.images && post.images.length > 0) {
        // Fallback: convert raw image paths to attachments
        post.images.forEach((img, index) => {
            // Ensure image URL has proper prefix
            let imageUrl = img;
            if (img && !img.startsWith('/') && !img.startsWith('http')) {
                imageUrl = `/storage/${img}`;
            }
            postAttachments.push({
                id: `raw-img-${index}`,
                type: 'image',
                url: imageUrl,
            });
        });
    }

    // Determine origin and prepare author data
    const groupId = post.group?.id;
    const orgId = post.organization?.id;
    const origin: 'user' | 'organization' | 'group' = groupId
        ? 'group'
        : orgId
          ? 'organization'
          : 'user';

    const primaryAuthor =
        origin === 'group' && post.group
            ? {
                  name: post.group.name,
                  avatar: post.group.logo,
              }
            : origin === 'organization' && post.organization
              ? {
                    name: post.organization.name,
                    avatar: post.organization.logo,
                }
              : post.user
                ? {
                      name: post.user.name,
                      avatar: post.user.avatar,
                  }
                : origin === 'group'
                  ? {
                        name: 'Group',
                        avatar: undefined,
                    }
                  : origin === 'organization'
                    ? {
                          name: 'Organization',
                          avatar: undefined,
                      }
                    : undefined;

    const secondaryAuthor =
        origin === 'group' && post.user
            ? {
                  name: post.user.name,
                  avatar: post.user.avatar,
              }
            : undefined;

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="bg-card h-[90vh] p-2 sm:p-4 sm:max-w-md">
                    <DialogHeader className="flex flex-row items-center justify-between">
                        <DialogTitle>Share {post.kind === 'scholarship' ? 'Scholarship' : 'Post'}</DialogTitle>
                        <button
                            onClick={onClose}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                            aria-label="Close modal"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </DialogHeader>
                    {/* Post Preview using SharedPostCard or ScholarshipSharePostCard */}
                    {post.kind === 'scholarship' ? (
                        <ScholarshipSharePostCard
                            cardId={`share-modal-${post.id}`}
                            author={primaryAuthor}
                            secondaryAuthor={secondaryAuthor}
                            origin={origin}
                            title={post.title}
                            body={post.content}
                            attachments={postAttachments}
                            scholarship={post.scholarship}
                            className="mb-4"
                        />
                    ) : (
                        <SharedPostCard
                            cardId={`share-modal-${post.id}`}
                            author={primaryAuthor}
                            secondaryAuthor={secondaryAuthor}
                            origin={origin}
                            body={post.content || post.title}
                            attachments={postAttachments}
                            className="mb-4"
                        />
                    )}

                    {/* Share Options */}
                    <div className="space-y-3">
                        {/* Share via Message Button */}
                        <Button
                            variant="outline"
                            onClick={handleShareViaMessage}
                            className="flex bg-secondary w-full items-center justify-center space-x-2"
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
