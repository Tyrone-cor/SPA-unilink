import { useId, useMemo } from 'react';
import { Children, cloneElement, isValidElement, ReactElement, ReactNode } from 'react';

interface SvgIconProps {
    children: React.ReactNode;
    className?: string;
    viewBox?: string;
}

/**
 * Wrapper component for inline SVGs that automatically generates unique gradient IDs
 * to prevent conflicts when multiple instances of the same icon are rendered.
 * 
 * Based on the Blade icon component pattern, this ensures each SVG instance
 * has unique gradient references even when used multiple times on the same page.
 * 
 * @example
 * ```tsx
 * <SvgIcon className="w-6 h-6" viewBox="0 0 1024 1024">
 *   <defs>
 *     <linearGradient id="gradient_0" ...>
 *       <stop offset="0" stopColor="#7BC74D" />
 *     </linearGradient>
 *   </defs>
 *   <path fill="url(#gradient_0)" ... />
 * </SvgIcon>
 * ```
 */
export function SvgIcon({ children, className = 'w-5 h-5', viewBox = '0 0 24 24' }: SvgIconProps) {
    // Generate a unique ID for this icon instance
    const uniqueId = useId().replace(/:/g, '_');

    // Process the SVG content to replace gradient IDs with unique ones
    // Memoize to avoid unnecessary re-processing
    const processedChildren = useMemo(
        () => processChildren(children, uniqueId),
        [children, uniqueId]
    );

    return (
        <svg
            className={className}
            viewBox={viewBox}
            fill="currentColor"
            stroke="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {processedChildren}
        </svg>
    );
}

/**
 * Process all children recursively
 */
function processChildren(children: ReactNode, uniqueId: string): ReactNode {
    return Children.map(children, (child) => {
        if (!isValidElement(child)) {
            return child;
        }
        return processElement(child, uniqueId);
    });
}

/**
 * Process a single React element, replacing gradient IDs and references
 */
function processElement(element: ReactElement, uniqueId: string): ReactElement {
    const props = element.props as Record<string, any>;
    const newProps: Record<string, any> = {};

    // Process all props
    for (const [key, value] of Object.entries(props)) {
        if (key === 'children') {
            // Handle children separately
            continue;
        }

        // Replace id prop for any gradient/pattern/filter definitions
        if (key === 'id' && typeof value === 'string') {
            // Match gradient_N, or single letter IDs (a, b, c, etc.)
            if (value.match(/^(gradient_\d+|[a-z])$/)) {
                newProps[key] = `${uniqueId}_${value}`;
            } else {
                newProps[key] = value;
            }
        }
        // Replace fill prop that references gradients
        else if (key === 'fill' && typeof value === 'string' && value.startsWith('url(#')) {
            // Extract the ID from url(#something)
            const match = value.match(/^url\(#([^)]+)\)$/);
            if (match) {
                const refId = match[1];
                // Check if it's a gradient ID we need to replace
                if (refId.match(/^(gradient_\d+|[a-z])$/)) {
                    newProps[key] = `url(#${uniqueId}_${refId})`;
                } else {
                    newProps[key] = value;
                }
            } else {
                newProps[key] = value;
            }
        }
        // Replace xlink:href or href props that reference gradients
        else if ((key === 'xlink:href' || key === 'href') && typeof value === 'string' && value.startsWith('#')) {
            const refId = value.substring(1);
            if (refId.match(/^(gradient_\d+|[a-z])$/)) {
                newProps[key] = `#${uniqueId}_${refId}`;
            } else {
                newProps[key] = value;
            }
        }
        else {
            newProps[key] = value;
        }
    }

    // Recursively process children
    const processedChildren = props.children 
        ? processChildren(props.children, uniqueId)
        : undefined;

    return cloneElement(element, newProps, processedChildren);
}
