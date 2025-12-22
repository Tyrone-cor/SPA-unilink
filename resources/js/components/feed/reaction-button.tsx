import { cn } from '@/lib/utils';
import { ThumbsUp } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { ReactionIcon, REACTION_META, REACTION_TYPES, ReactionType } from './reactions';

interface ReactionButtonProps {
    currentReaction?: ReactionType | null;
    onReact?: (type: ReactionType) => void;
    className?: string;
}

export function ReactionButton({ currentReaction, onReact, className }: ReactionButtonProps) {
    const [isHovering, setIsHovering] = useState(false);
    const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
    const containerRef = useRef<HTMLDivElement>(null);

    const handleMouseEnter = () => {
        if (!onReact) return; // Don't show picker if reactions are disabled
        timeoutRef.current = setTimeout(() => {
            setIsHovering(true);
        }, 500); // 500ms delay for "long press" feel on hover
    };

    const handleMouseLeave = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        // Add a small delay before closing to allow moving to the popup
        setTimeout(() => {
            if (!containerRef.current?.matches(':hover')) {
                setIsHovering(false);
            }
        }, 100);
    };

    const handleTouchStart = () => {
        if (!onReact) return; // Don't show picker if reactions are disabled
        timeoutRef.current = setTimeout(() => {
            setIsHovering(true);
        }, 500);
    };

    const handleTouchEnd = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
    };

    const handleClick = () => {
        if (!onReact) return;
        if (currentReaction) {
            onReact(currentReaction); // Toggle off
        } else {
            onReact('like'); // Default to like
        }
    };

    const currentMeta = currentReaction ? REACTION_META[currentReaction] : null;

    return (
        <div
            ref={containerRef}
            className="relative inline-block"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
        >
            {/* Reaction Popup */}
            <div
                className={cn(
                    'absolute bottom-full left-0 mb-2 flex items-center gap-2 rounded-full bg-white p-1 shadow-lg ring-1 ring-black/5 transition-all duration-200 bg-secondary dark:ring-white/10',
                    isHovering
                        ? 'visible translate-y-0 opacity-100 scale-100'
                        : 'invisible translate-y-2 opacity-0 scale-95 pointer-events-none'
                )}
                style={{ zIndex: 50 }}
            >
                {REACTION_TYPES.map((type) => (
                    <button
                        key={type}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (onReact) {
                                onReact(type);
                            }
                            setIsHovering(false);
                        }}
                        className="group relative flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:-translate-y-2 hover:cursor-pointer hover:scale-140 focus:outline-none"
                        title={REACTION_META[type].label}
                    >
                        <div
                            className="flex h-full w-full items-center justify-center rounded-full transition-transform duration-200"
                            style={{
                                background: REACTION_META[type].gradient,
                            }}
                        >
                            <ReactionIcon type={type} className="!h-9 !w-9" />
                        </div>
                        <span className="absolute -top-8 left-1/2 -translate-x-1/2 rounded bg-black/75 px-2 py-1 text-xs font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                            {REACTION_META[type].label}
                        </span>
                    </button>
                ))}
            </div>

            {/* Main Button */}
            <button
                type="button"
                onClick={handleClick}
                className={cn(
                    'flex items-center space-x-1 cursor-pointer sm:space-x-2 rounded-lg px-2 py-1.5 sm:px-4 transition-colors theme-transition',
                    currentReaction
                        ? 'bg-secondary-hover text-primary'
                        : 'text-second-darkest cursor-pointer hover:bg-secondary-hover',
                    className
                )}
                style={currentReaction ? { color: currentMeta?.color } : undefined}
            >
                {currentReaction ? (
                    <div
                        className="flex !h-6 !w-6 items-center justify-center rounded-full"
                        style={{ background: currentMeta?.gradient }}
                    >
                        <ReactionIcon type={currentReaction} className="!h-5 !w-5" />
                    </div>
                ) : (
                    <ThumbsUp className="!h-5 !w-5" />
                )}
                <span className="text-xs sm:text-sm font-medium">
                    {currentReaction ? currentMeta?.label : 'Like'}
                </span>
            </button>
        </div>
    );
}
