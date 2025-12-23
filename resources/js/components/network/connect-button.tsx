import { toggleFollow } from '@/actions/App/Http/Controllers/ConnectionController';
import { Button } from '@/components/ui/button';
import { getFetchHeaders } from '@/lib/utils';
import { Loader2, UserMinus, UserPlus } from 'lucide-react';
import { useState } from 'react';

interface ConnectButtonProps {
    userId: number;
    isConnected: boolean;
    onConnectionChange?: (
        isConnected: boolean,
        connectionsCount: number,
    ) => void;
    variant?: 'default' | 'compact';
    className?: string;
}

export function ConnectButton({
    userId,
    isConnected: initialIsConnected,
    onConnectionChange,
    variant = 'default',
    className = '',
}: ConnectButtonProps) {
    const [isConnected, setIsConnected] = useState(initialIsConnected);
    const [isLoading, setIsLoading] = useState(false);

    const handleToggleConnection = async () => {
        setIsLoading(true);

        try {
            const response = await fetch(toggleFollow.url(userId), {
                method: 'POST',
                headers: getFetchHeaders(),
                credentials: 'include',
            });

            const data = await response.json();

            if (data.success) {
                setIsConnected(data.is_connected);
                onConnectionChange?.(data.is_connected, data.connections_count);
            }
        } catch (error) {
            console.error('Error toggling connection:', error);
        } finally {
            setIsLoading(false);
        }
    };

    if (variant === 'compact') {
        return (
            <Button
                size="sm"
                variant={isConnected ? 'outline' : 'default'}
                onClick={handleToggleConnection}
                disabled={isLoading}
                className={className}
            >
                {isLoading ? (
                    <Loader2 className="!h-4 !w-4 animate-spin" />
                ) : isConnected ? (
                    <>
                        <UserMinus className="!h-4 !w-4" />
                        <span className="sr-only md:not-sr-only md:ml-1">
                            Disconnect
                        </span>
                    </>
                ) : (
                    <>
                        <UserPlus className="!h-4 !w-4" />
                        <span className="sr-only md:not-sr-only md:ml-1">
                            Connect
                        </span>
                    </>
                )}
            </Button>
        );
    }

    return (
        <Button
            variant={isConnected ? 'outline' : 'default'}
            onClick={handleToggleConnection}
            disabled={isLoading}
            className={className}
        >
            {isLoading ? (
                <>
                    <Loader2 className="mr-2 !h-4 !w-4 animate-spin" />
                    Processing...
                </>
            ) : isConnected ? (
                <>
                    <UserMinus className="mr-2 !h-4 !w-4" />
                    Disconnect
                </>
            ) : (
                <>
                    <UserPlus className="mr-2 !h-4 !w-4" />
                    Connect
                </>
            )}
        </Button>
    );
}
