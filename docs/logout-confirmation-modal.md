# Logout Confirmation Modal

A clean and modern logout confirmation modal that prevents accidental logouts and provides a clear, professional user experience.

## Overview

The logout confirmation modal is a globally accessible component that appears whenever a user clicks "Logout" from any location in the application. It clearly explains the action and requires explicit confirmation before logging out.

## Features

✅ **Clean Modern Design**
- Uses a destructive red alert icon to indicate the serious nature of logout
- Centered modal with clear messaging
- Responsive and works on all device sizes

✅ **User-Friendly**
- Clear explanatory message about the logout action
- Two prominent action buttons (Cancel and Logout)
- Cancel button is the primary action to reduce accidental logouts
- Shows a loading state during logout

✅ **Accessible Everywhere**
- Works from header dropdown menu
- Works from left sidebar (desktop and mobile)
- Integrated using React Context for global state management
- No additional setup required for new logout buttons

✅ **Keyboard Friendly**
- Supports keyboard navigation
- Can be cancelled with ESC key (Dialog default behavior)

## Implementation Details

### Components

**1. Logout Confirmation Modal Component**
- Location: [`resources/js/components/logout-confirmation-modal.tsx`](resources/js/components/logout-confirmation-modal.tsx)
- Handles the UI for the confirmation modal
- Manages the logout POST request using Inertia's useForm hook
- Displays loading state with spinner during logout

**2. Logout Context**
- Location: [`resources/js/contexts/logout-context.tsx`](resources/js/contexts/logout-context.tsx)
- Provides global state management using React Context
- Exports `LogoutProvider` and `useLogoutConfirmation` hook
- Accessible from any component in the app

### Integration Points

The modal has been integrated into three places where users can logout:

1. **Header Dropdown Menu**
   - File: [`resources/js/layouts/app/unilink-header.tsx`](resources/js/layouts/app/unilink-header.tsx)
   - Location: User menu in the top navigation bar
   - Shows logout button in red color

2. **Left Sidebar (Desktop)**
   - File: [`resources/js/layouts/app/unilink-left-sidebar.tsx`](resources/js/layouts/app/unilink-left-sidebar.tsx)
   - Location: Bottom of the sidebar
   - Always visible on desktop

3. **User Menu Content (Dropdown)**
   - File: [`resources/js/components/user-menu-content.tsx`](resources/js/components/user-menu-content.tsx)
   - Replacement for direct logout link
   - Used in various dropdown menus

### App Layout Wrapper

The modal is wrapped with `LogoutProvider` in:
- File: [`resources/js/layouts/app/app-sidebar-layout.tsx`](resources/js/layouts/app/app-sidebar-layout.tsx)
- The provider is applied at the layout level to ensure it's available throughout the app

## Usage

### For Users
1. Click "Logout" from anywhere in the application
2. A confirmation modal will appear
3. Click "Cancel" to dismiss or "Logout" to confirm
4. The logout will be processed and the user will be redirected to login

### For Developers
To add a logout button that uses this modal in a new component:

```tsx
import { useLogoutConfirmation } from '@/contexts/logout-context';

export function MyComponent() {
  const { openLogoutConfirmation } = useLogoutConfirmation();

  return (
    <button onClick={openLogoutConfirmation}>
      Logout
    </button>
  );
}
```

**Important**: The component must be rendered within a tree that includes the `LogoutProvider`, which is already set up in the main app layout.

## Styling

The modal uses:
- **Destructive alert icon** (red) to indicate logout action
- **Tailwind CSS** for responsive styling
- **Light/Dark mode support** through the app's existing theme system
- **Consistent spacing and typography** with the rest of the application

### Color Classes Used
- Icon background: `bg-destructive/10` (red tint)
- Icon color: `text-destructive` (red)
- Logout button: `variant="destructive"` (red button)

## Dialog Behavior

The modal is built on top of the existing Dialog UI component from shadcn/ui, which provides:
- Modal overlay with backdrop
- Smooth open/close animations
- Proper focus management
- ESC key to close
- Click outside to close (on overlay)

## Testing

The logout functionality is tested with:
- Feature test: `tests/Feature/Auth/AuthenticationTest.php`
- Test name: `users can logout`
- Status: ✅ PASSING

Run the test with:
```bash
php artisan test --filter=logout
```

## Browser Support

Works with all modern browsers that support:
- React 19+
- CSS Grid and Flexbox
- Dialog element (or polyfill via Radix UI)
- Modern JavaScript ES2020+

## Future Enhancements

Potential improvements that could be added:
- [ ] Animation on icon (spin or rotate)
- [ ] Optional logout reason/survey before confirmation
- [ ] Session timeout warning before logout
- [ ] Logout analytics tracking
- [ ] Save unsaved data warning before logout
