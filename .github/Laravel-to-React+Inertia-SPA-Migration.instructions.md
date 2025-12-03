---
applyTo: '**'
---
# Laravel → React + Inertia SPA Migration Instructions

## Goal
Convert the Blade-based Laravel app located in SPA-unilink/original-unilink/ into a **React + Inertia.js** SPA inside SPA-unilink/, migrating the frontend and backend gradually to maintain stability throughout the transition.

---

## Project Structure 
- **`SPA-unilink/`** – New Laravel + React + Inertia.js SPA version.  
- **`SPA-unilink/original-unilink/`** – Existing full Laravel project (reference only). 
- **Do not modify `SPA-unilink/original-unilink/`**; use it only as a source of truth for UI/UX, routes, and backend behavior.

---

## Main Instructions
1. Always follow the exact same design from the original Laravel app. Convert the application **feature-by-feature**. Each feature must be fully functional before moving on.  
2. After completing each feature, **test it thoroughly**:
    - Navigation  
    - Data loading  
    - Forms & validation  
    - State persistence  
    - Page transitions  
3. Keep the implementation **clean, modular, and organized**. Avoid hidden logic, duplicated code, or UI inconsistencies.  
4. Follow **official documentation only**:
    - Inertia: [https://inertiajs.com/](https://inertiajs.com/)  
    - Laravel: [https://laravel.com/docs/12.x/](https://laravel.com/docs/12.x/)  
    - React + Vite defaults  
5. Follow modern best practices:
    - Use React functional components  
    - Use hooks (`useForm`, `usePage`)  
    - Keep components small  
    - Use Layout components for shared UI  
    - Avoid tightly coupling components  
    - Keep data-fetching in Laravel controllers, not React  
6. Use **Context7 MCP** for documentation and cross-checking during implementation.

---

## Add-ons / Special Rules
1. If something in the original Laravel app is poorly structured, unnecessarily complicated, or inefficient, **improve it properly in `SPA-unilink`** while keeping behavior consistent.   
2. Ensure all existing routes still work via:
    ```php
    return Inertia::render(...)
    ```  
3. Migrate all backend code to `SPA-unilink`:
    - Policies  
    - Middleware  
    - Form requests  
    - Validation rules  
    - Permissions  
    - Backend logic  
4. Always ensure:
    - No page refreshes on navigation  
    - All links use `<Link>` from Inertia  
    - All forms use Inertia form helpers (`useForm`)  
5. Every migrated page must:
    - Look visually consistent with the original  
    - Behave the same or better  
    - Avoid UX regressions  
6. Keep file organization consistent:
    - Pages → `resources/js/Pages`  
    - Components → `resources/js/Components`  
    - Layouts → `resources/js/Layouts`  
    - Shared logic → `resources/js/hooks` or `resources/js/utils`
7. Migrate assets (images, icons, styles) as needed, keeping paths updated.
8. Use my existing color scheme and design system from the original app.
9. Always use infinite scrolling with Inertia's `scroll()` method for feed-like pages.
---

## Additional Instructions (Optional but Recommended)

### Code Quality
- Use consistent naming conventions (PascalCase for components, camelCase for functions).  
- Avoid inline styles; use Tailwind or small CSS files.  
- Avoid large monolithic components.

### Performance
- Use lazy-loading for large pages.  
- Use pagination or infinite scroll for heavy data lists.  
- Avoid unnecessary re-renders.

### Testing
- After each feature migration, verify:
    - Form errors work  
    - Redirects work  
    - Authorization gates work  
    - Data stays consistent

### Security 
- Avoid exposing sensitive data to the frontend through Inertia props.
