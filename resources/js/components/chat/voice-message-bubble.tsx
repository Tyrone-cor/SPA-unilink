import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Mic } from 'lucide-react';

interface VoiceMessageBubbleProps {
    src: string;
    duration?: number;
    isSent?: boolean;
    isPlayed?: boolean;
}

export function VoiceMessageBubble({ 
    src,
    duration: initialDuration = 0, 
    isSent = false,
    isPlayed = false 
}: VoiceMessageBubbleProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [played, setPlayed] = useState(isPlayed);
    const [duration, setDuration] = useState(initialDuration);
    const [isLoaded, setIsLoaded] = useState(false);
    const [error, setError] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    // Helper to check if duration is valid
    const isValidDuration = useCallback((d: number): boolean => {
        return isFinite(d) && !isNaN(d) && d > 0;
    }, []);

    // Animation frame loop for smooth progress updates
    const updateProgress = useCallback(() => {
        if (audioRef.current && !audioRef.current.paused) {
            setCurrentTime(audioRef.current.currentTime);
            animationFrameRef.current = requestAnimationFrame(updateProgress);
        }
    }, []);

    // Start/stop animation frame when playing state changes
    useEffect(() => {
        if (isPlaying) {
            animationFrameRef.current = requestAnimationFrame(updateProgress);
        } else {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
                animationFrameRef.current = null;
            }
        }

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [isPlaying, updateProgress]);

    // Initialize audio element
    useEffect(() => {
        const audio = new Audio();
        audioRef.current = audio;
        
        // Set crossOrigin for CORS if needed
        audio.crossOrigin = 'anonymous';
        audio.preload = 'metadata';

        const handleLoadedMetadata = () => {
            if (isValidDuration(audio.duration)) {
                setDuration(audio.duration);
                setIsLoaded(true);
            }
        };

        const handleDurationChange = () => {
            if (isValidDuration(audio.duration)) {
                setDuration(audio.duration);
                setIsLoaded(true);
            }
        };

        const handleCanPlay = () => {
            if (isValidDuration(audio.duration)) {
                setDuration(audio.duration);
            }
            setIsLoaded(true);
        };

        const handleTimeUpdate = () => {
            setCurrentTime(audio.currentTime);
            // Also try to get duration during playback if we don't have it yet
            if (!isValidDuration(duration) && isValidDuration(audio.duration)) {
                setDuration(audio.duration);
            }
        };

        const handleEnded = () => {
            setIsPlaying(false);
            setPlayed(true);
            setCurrentTime(audio.duration);
        };

        const handleError = () => {
            console.error('Audio loading error:', audio.error);
            setError(true);
            setIsLoaded(true);
        };

        audio.addEventListener('loadedmetadata', handleLoadedMetadata);
        audio.addEventListener('durationchange', handleDurationChange);
        audio.addEventListener('canplay', handleCanPlay);
        audio.addEventListener('timeupdate', handleTimeUpdate);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('error', handleError);

        // Set the source after adding event listeners
        audio.src = src;
        audio.load();

        return () => {
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
            audio.removeEventListener('durationchange', handleDurationChange);
            audio.removeEventListener('canplay', handleCanPlay);
            audio.removeEventListener('timeupdate', handleTimeUpdate);
            audio.removeEventListener('ended', handleEnded);
            audio.removeEventListener('error', handleError);
            audio.pause();
            audio.src = '';
        };
    }, [src, isValidDuration]);

    const togglePlayback = async () => {
        if (!audioRef.current || error) return;

        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            // Reset if we're at the end
            if (isValidDuration(duration) && currentTime >= duration) {
                audioRef.current.currentTime = 0;
                setCurrentTime(0);
            }
            try {
                await audioRef.current.play();
                setIsPlaying(true);
                setPlayed(true);
            } catch (err) {
                console.error('Playback failed:', err);
                setError(true);
            }
        }
    };

    const formatTime = (seconds: number): string => {
        if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) {
            return '0:00';
        }
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    // Calculate progress safely
    const progress = isValidDuration(duration) 
        ? Math.min((currentTime / duration) * 100, 100)
        : 0;

    // Show loading state or display time
    const displayTime = isPlaying || currentTime > 0 
        ? formatTime(currentTime)
        : (isValidDuration(duration) ? formatTime(duration) : '0:00');

    return (
        <div
            className={`relative flex items-center gap-3 px-4 py-3 rounded-3xl max-w-xs ${
                isSent
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-tertiary/50 text-foreground'
            }`}
        >
            {/* Play/Pause Button */}
            <button
                onClick={togglePlayback}
                className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                    isSent
                        ? 'bg-white/20 hover:bg-white/30'
                        : 'bg-secondary hover:bg-secondary-hover'
                }`}
            >
                {isPlaying ? (
                    <Pause className="w-5 h-5" fill="currentColor" />
                ) : (
                    <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
                )}
            </button>

            {/* Waveform and Duration */}
            <div className="flex-1 flex items-center gap-2 min-w-0">
                {/* Waveform Visualization */}
                <div className="flex items-center gap-0.5 h-8">
                    {[3, 6, 4, 8, 5, 7, 4, 6, 5, 7, 6, 4, 5, 8, 6, 5, 7, 4, 6, 5].map((height, i) => (
                        <div
                            key={i}
                            className={`w-0.5 rounded-full transition-all duration-100 ${
                                (i / 20) * 100 <= progress
                                    ? isSent
                                        ? 'bg-white'
                                        : 'bg-primary'
                                    : isSent
                                    ? 'bg-white/40'
                                    : 'bg-muted-foreground/40'
                            }`}
                            style={{ height: `${height * 3}px` }}
                        />
                    ))}
                </div>

                {/* Duration */}
                <span className={`text-xs font-medium whitespace-nowrap ${
                    isSent ? 'text-primary-foreground' : 'text-muted-foreground'
                }`}>
                    {displayTime}
                </span>
            </div>

            {/* Microphone Icon (for received messages) */}
            {!isSent && (
                <Mic className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            )}
        </div>
    );
}
