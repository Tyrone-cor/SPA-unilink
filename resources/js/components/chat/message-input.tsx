import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAppearance } from '@/hooks/use-appearance';
import { type ChatMessage } from '@/types/chat';
import EmojiPicker, {
    EmojiClickData,
    EmojiStyle,
    Theme,
} from 'emoji-picker-react';
import GifPicker, { Theme as GifTheme } from 'gif-picker-react';
import {
    Film,
    Image as ImageIcon,
    Loader2,
    Mic,
    Paperclip,
    Send,
    Smile,
    StopCircle,
    X,
} from 'lucide-react';
import * as React from 'react';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreVertical } from 'lucide-react';

interface MessageInputProps {
    onSendMessage: (
        content: string,
        attachments?: File[],
        replyToId?: number,
    ) => Promise<void>;
    replyTo?: ChatMessage | null;
    onCancelReply?: () => void;
    onTyping?: (isTyping: boolean) => void;
    disabled?: boolean;
}

function AttachmentPreview({
    file,
    onRemove,
}: {
    file: File;
    onRemove: () => void;
}) {
    const [preview, setPreview] = React.useState<string | null>(null);

    React.useEffect(() => {
        if (file.type.startsWith('image/')) {
            const url = URL.createObjectURL(file);
            setPreview(url);
            return () => URL.revokeObjectURL(url);
        }
    }, [file]);

    return (
        <div className="group relative">
            {preview ? (
                <img
                    src={preview}
                    alt={file.name}
                    className="h-16 w-16 rounded-lg object-cover"
                />
            ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-muted">
                    <Paperclip className="!h-6 !w-6 text-muted-foreground" />
                </div>
            )}
            <button
                onClick={onRemove}
                className="absolute -top-1 -right-1 flex !h-5 !w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
            >
                <X className="!h-3 !w-3" />
            </button>
            <p className="absolute right-0 bottom-0 left-0 truncate rounded-b-lg bg-black/50 px-1 text-center text-[8px] text-white">
                {file.name.length > 12
                    ? `${file.name.slice(0, 12)}...`
                    : file.name}
            </p>
        </div>
    );
}

function ReplyPreview({
    message,
    onCancel,
}: {
    message: ChatMessage;
    onCancel: () => void;
}) {
    return (
        <div className="flex items-center gap-2 rounded-t-lg border-b bg-muted/50 px-3 py-2">
            <div className="h-8 w-1 rounded-full bg-primary" />
            <div className="min-w-0 flex-1">
                <p className="text-xs font-medium">{message.user?.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                    {message.content || 'Attachment'}
                </p>
            </div>
            <Button
                variant="ghost"
                size="icon"
                className="!h-6 !w-6"
                onClick={onCancel}
            >
                <X className="!h-4 !w-4" />
            </Button>
        </div>
    );
}

export function MessageInput({
    onSendMessage,
    replyTo,
    onCancelReply,
    onTyping,
    disabled,
}: MessageInputProps) {
    const { appearance } = useAppearance();
    const [attachments, setAttachments] = React.useState<File[]>([]);
    const [isRecording, setIsRecording] = React.useState(false);
    const [recordingTime, setRecordingTime] = React.useState(0);
    const [isSending, setIsSending] = React.useState(false);
    const [emojiOpen, setEmojiOpen] = React.useState(false);
    const [gifOpen, setGifOpen] = React.useState(false);
    // Track content for send button visibility only
    const [hasContent, setHasContent] = React.useState(false);
    const [gifPreview, setGifPreview] = React.useState<string | null>(null);
    const [selectedGif, setSelectedGif] = React.useState<{ url: string; title: string } | null>(null);

    // Tenor API configuration
    const tenorApiKey = import.meta.env.VITE_TENOR_API_KEY;
    const hasConfiguredTenorKey = Boolean(tenorApiKey && tenorApiKey !== 'your-tenor-api-key');
    const [gifStatus, setGifStatus] = React.useState<'idle' | 'checking' | 'ready' | 'error'>('idle');
    const [gifError, setGifError] = React.useState<string | null>(null);

    const textareaRef = React.useRef<HTMLTextAreaElement>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);
    const imageInputRef = React.useRef<HTMLInputElement>(null);
    const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
    const audioChunksRef = React.useRef<Blob[]>([]);
    const typingTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
    const resizeRafRef = React.useRef<number | null>(null);

    // Get the appropriate emoji picker theme based on the current appearance
    const getEmojiPickerTheme = (): Theme => {
        if (appearance === 'system') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches
                ? Theme.DARK
                : Theme.LIGHT;
        }
        return appearance === 'dark' ? Theme.DARK : Theme.LIGHT;
    };

    // Emoji picker component with theme support
    const EmojiPickerComponent = React.useMemo(() => {
        const handleEmojiClick = (emojiData: EmojiClickData) => {
            if (textareaRef.current) {
                const textarea = textareaRef.current;
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                const currentValue = textarea.value;
                const emoji = emojiData.emoji;
                const newValue =
                    currentValue.substring(0, start) +
                    emoji +
                    currentValue.substring(end);
                textarea.value = newValue;

                // Move cursor after emoji
                const newCursorPos = start + emoji.length;
                textarea.setSelectionRange(newCursorPos, newCursorPos);

                // Update hasContent state
                setHasContent(newValue.trim().length > 0);
            }
            textareaRef.current?.focus();
        };

        return () => (
            <EmojiPicker
                onEmojiClick={handleEmojiClick}
                theme={getEmojiPickerTheme()}
                emojiStyle={EmojiStyle.APPLE}
                height={400}
                width={350}
                searchPlaceHolder="Search emoji..."
                previewConfig={{
                    showPreview: false,
                }}
                lazyLoadEmojis={true}
            />
        );
    }, [appearance]);

    // Get GIF picker theme - memoized and reactive to appearance changes
    const gifPickerTheme = React.useMemo(() => {
        return appearance === 'dark' || (appearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? GifTheme.DARK : GifTheme.LIGHT;
    }, [appearance]);

    // GIF picker component
    const handleGifSelect = React.useCallback((gif: any) => {
        // Use the GIF URL from the Tenor API response
        const gifUrl = gif.media_formats?.gif?.url || gif.url || '';
        const gifTitle = gif.title || 'GIF';

        // Only set preview and selection if URL is valid
        if (!gifUrl || typeof gifUrl !== 'string' || !gifUrl.trim()) {
            return;
        }

        // Store GIF separately - don't modify textarea
        setSelectedGif({ url: gifUrl, title: gifTitle });
        setGifPreview(gifUrl);
        setHasContent(true);

        textareaRef.current?.focus();
        setGifOpen(false);
    }, []);

    // Preflight check for Tenor API
    React.useEffect(() => {
        if (!hasConfiguredTenorKey) {
            setGifStatus('error');
            setGifError('Tenor API key not configured');
            return;
        }

        setGifStatus('checking');
        setGifError(null);

        // Test the API key with a simple request
        fetch(
            `https://tenor.googleapis.com/v2/categories?key=${tenorApiKey}&limit=1`,
            {
                method: 'GET',
            },
        )
            .then((response) => {
                if (response.ok) {
                    setGifStatus('ready');
                } else {
                    setGifStatus('error');
                    if (response.status === 400 || response.status === 403) {
                        setGifError(
                            'Invalid Tenor API key. Please check your configuration.',
                        );
                    } else {
                        setGifError(
                            `Tenor API error: ${response.status} ${response.statusText}`,
                        );
                    }
                }
            })
            .catch((error) => {
                setGifStatus('error');
                setGifError(
                    `Network error connecting to Tenor: ${error.message}`,
                );
            });
    }, [tenorApiKey, hasConfiguredTenorKey]);

    // Handle typing indicator - debounced
    const handleTyping = React.useCallback(() => {
        onTyping?.(true);

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
            onTyping?.(false);
        }, 2000);
    }, [onTyping]);

    // Debounced resize function
    const resizeTextarea = React.useCallback(
        (textarea: HTMLTextAreaElement) => {
            if (resizeRafRef.current) {
                cancelAnimationFrame(resizeRafRef.current);
            }
            resizeRafRef.current = requestAnimationFrame(() => {
                textarea.style.height = 'auto';
                textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
            });
        },
        [],
    );

    // Handle content change - optimized to avoid unnecessary re-renders
    const handleContentChange = React.useCallback(
        (e: React.ChangeEvent<HTMLTextAreaElement>) => {
            const textarea = e.target;
            const newHasContent = textarea.value.trim().length > 0 || selectedGif !== null;

            // Only update React state if hasContent actually changed (for send button)
            setHasContent((prev) => {
                if (prev !== newHasContent) return newHasContent;
                return prev;
            });

            // Debounce typing indicator - only notify after 300ms of no typing
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
            typingTimeoutRef.current = setTimeout(() => {
                handleTyping();
            }, 300);

            // Debounce resize using requestAnimationFrame
            resizeTextarea(textarea);
        },
        [handleTyping, resizeTextarea, selectedGif],
    );

    // Handle file selection
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length + attachments.length > 10) {
            alert('You can only attach up to 10 files');
            return;
        }
        setAttachments((prev) => [...prev, ...files]);
        e.target.value = '';
    };

    // Remove attachment
    const removeAttachment = (index: number) => {
        setAttachments((prev) => prev.filter((_, i) => i !== index));
    };

    // Start audio recording
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
            });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                audioChunksRef.current.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(audioChunksRef.current, {
                    type: 'audio/webm',
                });
                const audioFile = new File(
                    [audioBlob],
                    `audio_${Date.now()}.webm`,
                    {
                        type: 'audio/webm',
                    },
                );

                stream.getTracks().forEach((track) => track.stop());

                // Send audio as attachment
                setIsSending(true);
                try {
                    await onSendMessage('', [audioFile], replyTo?.id);
                    onCancelReply?.();
                } catch (err) {
                    console.error('Failed to send audio:', err);
                } finally {
                    setIsSending(false);
                    setRecordingTime(0);
                }
            };

            mediaRecorder.start();
            setIsRecording(true);

            // Update recording time
            const interval = setInterval(() => {
                setRecordingTime((prev) => prev + 1);
            }, 1000);

            mediaRecorder.addEventListener('stop', () => {
                clearInterval(interval);
            });
        } catch (err) {
            console.error('Failed to start recording:', err);
            alert('Could not access microphone');
        }
    };

    // Stop audio recording
    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    // Handle send
    const handleSend = async () => {
        const content = textareaRef.current?.value || '';
        const textContent = content.trim();
        
        if (
            (!textContent && attachments.length === 0 && !selectedGif) ||
            isSending ||
            disabled
        )
            return;

        const messageAttachments = [...attachments];
        const messageReplyToId = replyTo?.id;
        const hasAttachments = messageAttachments.length > 0;
        const gifToSend = selectedGif;

        // Extract URLs from text
        const urlRegex = /https?:\/\/[^\s<]+[^<.,:;"')\]\s]/g;
        const urls = textContent.match(urlRegex) || [];
        const textWithoutUrls = textContent.replace(urlRegex, '').trim();

        // Clear input immediately for instant feedback
        if (textareaRef.current) {
            textareaRef.current.value = '';
            textareaRef.current.style.height = 'auto';
        }
        setHasContent(false);
        setAttachments([]);
        setGifPreview(null);
        setSelectedGif(null);
        onCancelReply?.();

        // Complex message with multiple types - split them
        const hasText = textWithoutUrls.length > 0;
        const hasUrls = urls.length > 0;
        
        // If there's text + (GIF or URLs or attachments), send them separately
        if (hasText && (gifToSend || hasUrls || hasAttachments)) {
            // Send text first
            await onSendMessage(textWithoutUrls, [], messageReplyToId);
            
            // Then send URLs as separate messages
            if (hasUrls) {
                for (const url of urls) {
                    await onSendMessage(url, [], undefined);
                }
            }
            
            // Then send GIF if present
            if (gifToSend) {
                const gifMarkdown = `![${gifToSend.title}](${gifToSend.url})`;
                await onSendMessage(gifMarkdown, [], undefined);
            }
            
            // Finally send attachments
            if (hasAttachments) {
                await onSendMessage('', messageAttachments, undefined);
            }
            return;
        }

        // If only GIF, send it
        if (gifToSend && !hasText && !hasUrls && !hasAttachments) {
            const gifMarkdown = `![${gifToSend.title}](${gifToSend.url})`;
            await onSendMessage(gifMarkdown, [], messageReplyToId);
            return;
        }

        // If only URLs (no text), send each URL separately
        if (hasUrls && !hasText && !gifToSend && !hasAttachments) {
            for (const url of urls) {
                await onSendMessage(url, [], messageReplyToId);
            }
            return;
        }

        // If only attachments (no text, URLs, or GIF), send them
        if (hasAttachments && !hasText && !hasUrls && !gifToSend) {
            setIsSending(true);
            try {
                await onSendMessage('', messageAttachments, messageReplyToId);
            } catch (err) {
                console.error('Failed to send message:', err);
            } finally {
                setIsSending(false);
            }
            return;
        }

        // Regular text-only message (no URLs, GIFs, or attachments)
        if (textContent && !hasUrls && !gifToSend && !hasAttachments) {
            onSendMessage(textContent, [], messageReplyToId);
            return;
        }

        // Fallback - send as-is
        onSendMessage(textContent, messageAttachments, messageReplyToId).catch((err) => {
            console.error('Failed to send message:', err);
        });
    };

    // Handle keyboard shortcuts
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Format recording time
    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${String(secs).padStart(2, '0')}`;
    };

    return (
        <div className="border-t bg-card/30">
            {/* Reply preview */}
            {replyTo && onCancelReply && (
                <ReplyPreview message={replyTo} onCancel={onCancelReply} />
            )}

            {/* Attachments preview */}
            {attachments.length > 0 && (
                <div className="flex gap-2 overflow-x-auto p-3">
                    {attachments.map((file, index) => (
                        <AttachmentPreview
                            key={index}
                            file={file}
                            onRemove={() => removeAttachment(index)}
                        />
                    ))}
                </div>
            )}

            {/* GIF preview */}
            {gifPreview && (
                <div className="flex gap-2 p-3">
                    <div className="group relative">
                        {gifPreview && typeof gifPreview === 'string' && gifPreview.trim() ? (
                            <img
                                src={gifPreview}
                                alt="GIF Preview"
                                className="max-h-32 rounded-lg object-contain"
                            />
                        ) : (
                            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-muted">
                                <Paperclip className="!h-6 !w-6 text-muted-foreground" />
                            </div>
                        )}
                        <button
                            onClick={() => {
                                setGifPreview(null);
                                setSelectedGif(null);
                                const newHasContent = (textareaRef.current?.value.trim().length ?? 0) > 0;
                                setHasContent(newHasContent);
                            }}
                            className="absolute -top-1 -right-1 flex !h-5 !w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
                        >
                            <X className="!h-3 !w-3" />
                        </button>
                    </div>
                </div>
            )}

            {/* Recording indicator */}
            {isRecording && (
                <div className="flex items-center gap-3 bg-destructive/10 px-4 py-2">
                    <div className="!h-3 !w-3 animate-pulse rounded-full bg-destructive" />
                    <span className="text-sm font-medium text-destructive">
                        Recording {formatTime(recordingTime)}
                    </span>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={stopRecording}
                        className="ml-auto"
                    >
                        <StopCircle className="mr-1 !h-4 !w-4" />
                        Stop
                    </Button>
                </div>
            )}

            {/* Input area */}
            <div className="flex flex-row items-end p-3 px-0 sm:gap-2 sm:px-2">
                {/* Attachment buttons */}
                <div className="flex gap-1">
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={handleFileSelect}
                    />
                    <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleFileSelect}
                    />

                    {/* Desktop view - show buttons inline */}
                    <div className="hidden gap-1 sm:flex">
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    disabled={disabled || isRecording}
                                >
                                    <Paperclip className="!h-5 !w-5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Attach file</TooltipContent>
                        </Tooltip>

                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() =>
                                        imageInputRef.current?.click()
                                    }
                                    disabled={disabled || isRecording}
                                >
                                    <ImageIcon className="!h-5 !w-5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Share image</TooltipContent>
                        </Tooltip>

                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setGifOpen(true)}
                                    disabled={disabled || isRecording}
                                >
                                    <Film className="!h-5 !w-5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Share GIF</TooltipContent>
                        </Tooltip>
                    </div>

                    {/* Mobile view - show dropdown menu */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild className="sm:hidden">
                            <Button
                                variant="ghost"
                                size="icon"
                                disabled={disabled || isRecording}
                            >
                                <MoreVertical className="!h-5 !w-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onClick={() => fileInputRef.current?.click()}
                                disabled={disabled || isRecording}
                            >
                                <Paperclip className="mr-2 h-4 w-4" />
                                Attach file
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => imageInputRef.current?.click()}
                                disabled={disabled || isRecording}
                            >
                                <ImageIcon className="mr-2 h-4 w-4" />
                                Share image
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onClick={() => setGifOpen(true)}
                                disabled={disabled || isRecording}
                            >
                                <Film className="mr-2 h-4 w-4" />
                                Share GIF
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Text input */}
                <div className="relative flex-1">
                    <Textarea
                        ref={textareaRef}
                        placeholder="Type a message..."
                        onChange={handleContentChange}
                        onKeyDown={handleKeyDown}
                        disabled={disabled || isRecording}
                        className="max-h-[120px] min-h-[40px] resize-none pr-10"
                        rows={1}
                    />
                    <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute right-1 bottom-1 !h-8 !w-8"
                                disabled={disabled || isRecording}
                            >
                                <Smile className="!h-5 !w-5" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent
                            side="top"
                            align="end"
                            className="w-auto border-0 p-0 [&_.epr-body]:touch-pan-y"
                            onInteractOutside={(e) => {
                                // Prevent closing when clicking on textarea
                                if (
                                    textareaRef.current?.contains(
                                        e.target as Node,
                                    )
                                ) {
                                    e.preventDefault();
                                }
                            }}
                        >
                            <EmojiPickerComponent />
                        </PopoverContent>
                    </Popover>

                    <Popover open={gifOpen} onOpenChange={setGifOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute right-9 bottom-1 !h-8 !w-8"
                                disabled={disabled || isRecording}
                            >
                                <Film className="!h-0 !w-0" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent
                            side="top"
                            align="end"
                            className="w-auto border-0 p-0"
                            onInteractOutside={(e) => {
                                // Prevent closing when clicking on textarea
                                if (
                                    textareaRef.current?.contains(
                                        e.target as Node,
                                    )
                                ) {
                                    e.preventDefault();
                                }
                            }}
                        >
                            {gifStatus === 'ready' && hasConfiguredTenorKey ? (
                                <GifPicker
                                    onGifClick={handleGifSelect}
                                    tenorApiKey={tenorApiKey as string}
                                    width={350}
                                    height={400}
                                    theme={gifPickerTheme}
                                />
                            ) : gifStatus === 'checking' ? (
                                <div className="flex w-full items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
                                    <Loader2 className="!h-4 !w-4 animate-spin" />
                                    <span>Connecting to Tenor…</span>
                                </div>
                            ) : (
                                <div className="flex w-full items-center justify-center p-4 text-sm text-muted-foreground">
                                    <p>
                                        {gifError ||
                                            'GIF picker not configured. Add a valid VITE_TENOR_API_KEY to .env and restart the dev server.'}
                                    </p>
                                </div>
                            )}
                        </PopoverContent>
                    </Popover>
                </div>

                {/* Send/Record buttons */}
                <div className="flex gap-1">
                    {hasContent || attachments.length > 0 ? (
                        <Button
                            onClick={handleSend}
                            disabled={isSending || disabled}
                            size="icon"
                        >
                            {isSending ? (
                                <Loader2 className="!h-5 !w-5 animate-spin" />
                            ) : (
                                <Send className="!h-5 !w-5" />
                            )}
                        </Button>
                    ) : (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant={
                                        isRecording ? 'destructive' : 'ghost'
                                    }
                                    size="icon"
                                    onClick={
                                        isRecording
                                            ? stopRecording
                                            : startRecording
                                    }
                                    disabled={disabled}
                                >
                                    {isRecording ? (
                                        <StopCircle className="!h-5 !w-5" />
                                    ) : (
                                        <Mic className="!h-5 !w-5" />
                                    )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                {isRecording
                                    ? 'Stop recording'
                                    : 'Record audio'}
                            </TooltipContent>
                        </Tooltip>
                    )}
                </div>
            </div>
        </div>
    );
}
