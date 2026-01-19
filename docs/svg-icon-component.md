# SVG Icon Component

## Overview

The `SvgIcon` component is a wrapper for inline SVGs that automatically generates unique gradient IDs to prevent conflicts when multiple instances of the same icon are rendered on the page.

## Problem It Solves

When using inline SVGs with gradients, each gradient needs a unique ID. Without unique IDs, if you render the same icon multiple times on a page, the gradient references will conflict and the colors may not render correctly.

### Before (Problem):
```tsx
// Icon 1
<svg>
  <defs>
    <linearGradient id="gradient_0">...</linearGradient>
  </defs>
  <path fill="url(#gradient_0)" />
</svg>

// Icon 2 (same icon, conflicts!)
<svg>
  <defs>
    <linearGradient id="gradient_0">...</linearGradient>
  </defs>
  <path fill="url(#gradient_0)" />
</svg>
```

### After (Solution):
```tsx
// Icon 1
<SvgIcon>
  <defs>
    <linearGradient id="gradient_0">...</linearGradient>
  </defs>
  <path fill="url(#gradient_0)" />
</SvgIcon>

// Icon 2 (no conflicts!)
<SvgIcon>
  <defs>
    <linearGradient id="gradient_0">...</linearGradient>
  </defs>
  <path fill="url(#gradient_0)" />
</SvgIcon>
```

The component automatically converts:
- `id="gradient_0"` → `id="r1:_gradient_0"` (Icon 1)
- `id="gradient_0"` → `id="r2:_gradient_0"` (Icon 2)
- `fill="url(#gradient_0)"` → `fill="url(#r1:_gradient_0)"` (Icon 1)
- `fill="url(#gradient_0)"` → `fill="url(#r2:_gradient_0)"` (Icon 2)

## Usage

```tsx
import { SvgIcon } from '@/components/ui/svg-icon';

<SvgIcon className="w-6 h-6" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient
      id="gradient_0"
      gradientUnits="userSpaceOnUse"
      x1="260.15881"
      y1="138.87811"
      x2="304.52963"
      y2="39.06657"
    >
      <stop offset="0" stopColor="#7BC74D" />
      <stop offset="1" stopColor="#8AEDF5" />
    </linearGradient>
  </defs>
  <path
    fill="url(#gradient_0)"
    transform="scale(2 2)"
    d="M271.863 131.06C267.94..."
  />
</SvgIcon>
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | required | The SVG content (paths, defs, etc.) |
| `className` | `string` | `"w-5 h-5"` | CSS classes for styling the icon |
| `viewBox` | `string` | `"0 0 24 24"` | SVG viewBox attribute |

## Implementation Details

The component uses React's `useId()` hook to generate a unique ID for each icon instance. It then recursively processes the children to:

1. Replace gradient IDs (e.g., `gradient_0` → `uniqueId_gradient_0`)
2. Update gradient references in `fill`, `href`, and `xlink:href` attributes
3. Preserve all other SVG attributes and structure

## Inspired By

This component is based on the Blade icon component pattern used in Laravel applications, which uses PHP to generate unique IDs at render time. This React version achieves the same result using React's built-in hooks.

## Notes

- The component only replaces IDs that match the pattern `gradient_\d+` (e.g., `gradient_0`, `gradient_1`)
- All other IDs and attributes are left unchanged
- The component adds `fill="currentColor"` and `stroke="none"` by default, which can be overridden by child elements
- The `xmlns="http://www.w3.org/2000/svg"` attribute is automatically added
