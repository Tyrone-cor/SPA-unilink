declare module '@microlink/react' {
    import { ComponentType, CSSProperties, ReactNode } from 'react';

    interface MicrolinkProps {
        /** The URL to create a preview for */
        url: string;
        /** The size of the card: 'small' | 'normal' | 'large' */
        size?: 'small' | 'normal' | 'large';
        /** Custom styles for the card */
        style?: CSSProperties;
        /** Custom class name */
        className?: string;
        /** Media types to display: 'image' | 'logo' | 'video' | 'audio' | 'screenshot' | 'iframe' */
        media?: string | string[];
        /** Enable auto contrast based on dominant color */
        contrast?: boolean;
        /** Direction: 'ltr' | 'rtl' */
        direction?: 'ltr' | 'rtl';
        /** Force refresh (bypass cache) */
        force?: boolean;
        /** Prerender mode for SPAs */
        prerender?: 'auto' | boolean;
        /** API key for Microlink */
        apiKey?: string;
        /** Custom API endpoint */
        endpoint?: string;
        /** Cache TTL in milliseconds */
        ttl?: number;
        /** Custom headers */
        headers?: Record<string, string>;
        /** Show loading state */
        loading?: boolean;
        /** Callback when an error occurs */
        onError?: (error: Error) => void;
        /** Callback when data is loaded successfully */
        onSuccess?: (data: unknown) => void;
        /** Video/audio autoplay */
        autoPlay?: boolean;
        /** Show controls for media */
        controls?: boolean;
        /** Loop media playback */
        loop?: boolean;
        /** Mute media */
        muted?: boolean;
        /** Reference to media element */
        mediaRef?: React.Ref<HTMLVideoElement | HTMLAudioElement>;
        /** Custom link component */
        LinkComponent?: ComponentType<unknown>;
        /** Children to render inside the card */
        children?: ReactNode;
    }

    const Microlink: ComponentType<MicrolinkProps>;
    export default Microlink;
}
