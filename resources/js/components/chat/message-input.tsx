import * as React from 'react';
import {
    Send,
    Paperclip,
    Smile,
    Mic,
    X,
    Image as ImageIcon,
    StopCircle,
    Loader2,
} from 'lucide-react';
import EmojiPicker, { Theme, EmojiClickData, EmojiStyle } from 'emoji-picker-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { type ChatMessage } from '@/types/chat';
import { useAppearance } from '@/hooks/use-appearance';

interface MessageInputProps {
    onSendMessage: (content: string, attachments?: File[], replyToId?: number) => Promise<void>;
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
        <div className="relative group">
            {preview ? (
                <img
                    src={preview}
                    alt={file.name}
                    className="h-16 w-16 object-cover rounded-lg"
                />
            ) : (
                <div className="h-16 w-16 flex items-center justify-center bg-muted rounded-lg">
                    <Paperclip className="!h-6 !w-6 text-muted-foreground" />
                </div>
            )}
            <button
                onClick={onRemove}
                className="absolute -top-1 -right-1 !h-5 !w-5 flex items-center justify-center bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <X className="!h-3 !w-3" />
            </button>
            <p className="absolute bottom-0 left-0 right-0 text-[8px] text-center bg-black/50 text-white truncate rounded-b-lg px-1">
                {file.name.length > 12 ? `${file.name.slice(0, 12)}...` : file.name}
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
        <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-t-lg border-b">
            <div className="w-1 h-8 bg-primary rounded-full" />
            <div className="flex-1 min-w-0">
                <p className="text-xs font-medium">{message.user?.name}</p>
                <p className="text-xs text-muted-foreground truncate">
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
    // Track content for send button visibility only
    const [hasContent, setHasContent] = React.useState(false);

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
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? Theme.DARK : Theme.LIGHT;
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
                const newValue = currentValue.substring(0, start) + emoji + currentValue.substring(end);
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
    const resizeTextarea = React.useCallback((textarea: HTMLTextAreaElement) => {
        if (resizeRafRef.current) {
            cancelAnimationFrame(resizeRafRef.current);
        }
        resizeRafRef.current = requestAnimationFrame(() => {
            textarea.style.height = 'auto';
            textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
        });
    }, []);

    // Handle content change - optimized to avoid unnecessary re-renders
    const handleContentChange = React.useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const textarea = e.target;
        const newHasContent = textarea.value.trim().length > 0;
        
        // Only update React state if hasContent actually changed (for send button)
        setHasContent(prev => {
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
    }, [handleTyping, resizeTextarea]);

    // Handle file selection
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length + attachments.length > 10) {
            alert('You can only attach up to 10 files');
            return;
        }
        setAttachments(prev => [...prev, ...files]);
        e.target.value = '';
    };

    // Remove attachment
    const removeAttachment = (index: number) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    // Start audio recording
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                audioChunksRef.current.push(e.data);
            };

            mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const audioFile = new File([audioBlob], `audio_${Date.now()}.webm`, {
                    type: 'audio/webm',
                });
                
                stream.getTracks().forEach(track => track.stop());
                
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
                setRecordingTime(prev => prev + 1);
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
        if ((!content.trim() && attachments.length === 0) || isSending || disabled) return;

        const messageContent = content.trim();
        const messageAttachments = [...attachments];
        const messageReplyToId = replyTo?.id;
        const hasAttachments = messageAttachments.length > 0;

        // Clear input immediately for instant feedback
        if (textareaRef.current) {
            textareaRef.current.value = '';
            textareaRef.current.style.height = 'auto';
        }
        setHasContent(false);
        setAttachments([]);
        onCancelReply?.();

        // For text-only messages, fire and forget (optimistic update handles UI)
        // For messages with attachments, show loading state and wait
        if (hasAttachments) {
            setIsSending(true);
            try {
                await onSendMessage(messageContent, messageAttachments, messageReplyToId);
            } catch (err) {
                console.error('Failed to send message:', err);
            } finally {
                setIsSending(false);
            }
        } else {
            // Fire and forget for text-only messages - optimistic update handles display
            onSendMessage(messageContent, messageAttachments, messageReplyToId).catch(err => {
                console.error('Failed to send message:', err);
            });
        }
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
                <div className="flex gap-2 p-3 overflow-x-auto">
                    {attachments.map((file, index) => (
                        <AttachmentPreview
                            key={index}
                            file={file}
                            onRemove={() => removeAttachment(index)}
                        />
                    ))}
                </div>
            )}

            {/* Recording indicator */}
            {isRecording && (
                <div className="flex items-center gap-3 px-4 py-2 bg-destructive/10">
                    <div className="!h-3 !w-3 rounded-full bg-destructive animate-pulse" />
                    <span className="text-sm font-medium text-destructive">
                        Recording {formatTime(recordingTime)}
                    </span>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={stopRecording}
                        className="ml-auto"
                    >
                        <StopCircle className="!h-4 !w-4 mr-1" />
                        Stop
                    </Button>
                </div>
            )}

            {/* Input area */}
            <div className="flex items-end gap-2 p-3">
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

                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => fileInputRef.current?.click()}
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
                                onClick={() => imageInputRef.current?.click()}
                                disabled={disabled || isRecording}
                            >
                                <ImageIcon className="!h-5 !w-5" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>Share image</TooltipContent>
                    </Tooltip>
                </div>

                {/* Text input */}
                <div className="flex-1 relative">
                    <Textarea
                        ref={textareaRef}
                        placeholder="Type a message..."
                        onChange={handleContentChange}
                        onKeyDown={handleKeyDown}
                        disabled={disabled || isRecording}
                        className="min-h-[40px] max-h-[120px] resize-none pr-10"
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
                            className="p-0 w-auto border-0 [&_.epr-body]:touch-pan-y"
                            onInteractOutside={(e) => {
                                // Prevent closing when clicking on textarea
                                if (textareaRef.current?.contains(e.target as Node)) {
                                    e.preventDefault();
                                }
                            }}
                        >
                            <EmojiPickerComponent />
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
                                    variant={isRecording ? 'destructive' : 'ghost'}
                                    size="icon"
                                    onClick={isRecording ? stopRecording : startRecording}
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
                                {isRecording ? 'Stop recording' : 'Record audio'}
                            </TooltipContent>
                        </Tooltip>
                    )}
                </div>
            </div>
        </div>
    );
}
