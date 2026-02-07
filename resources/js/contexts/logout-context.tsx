import { createContext, ReactNode, useCallback, useContext, useState } from 'react';

interface LogoutContextValue {
    isLogoutConfirmationOpen: boolean;
    openLogoutConfirmation: () => void;
    closeLogoutConfirmation: () => void;
}

const LogoutContext = createContext<LogoutContextValue | undefined>(undefined);

export function LogoutProvider({ children }: { children: ReactNode }) {
    const [isLogoutConfirmationOpen, setIsLogoutConfirmationOpen] = useState(false);

    const openLogoutConfirmation = useCallback(() => {
        setIsLogoutConfirmationOpen(true);
    }, []);

    const closeLogoutConfirmation = useCallback(() => {
        setIsLogoutConfirmationOpen(false);
    }, []);

    return (
        <LogoutContext.Provider
            value={{
                isLogoutConfirmationOpen,
                openLogoutConfirmation,
                closeLogoutConfirmation,
            }}
        >
            {children}
        </LogoutContext.Provider>
    );
}

export function useLogoutConfirmation() {
    const context = useContext(LogoutContext);
    if (!context) {
        throw new Error(
            'useLogoutConfirmation must be used within LogoutProvider'
        );
    }
    return context;
}
