import type { LucideIcon } from 'lucide-react';

interface SectionButtonProps {
    icon: LucideIcon;
    label: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
}

export function SectionButton({
    icon: Icon,
    label,
    active,
    disabled,
    onClick,
}: SectionButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                active
                    ? 'bg-primary/15 text-primary ring-1 ring-primary/25'
                    : 'text-second-darkest hover:bg-secondary hover:text-darkest'
            } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
        >
            <Icon className="!h-4 !w-4" />
            {label}
        </button>
    );
}
