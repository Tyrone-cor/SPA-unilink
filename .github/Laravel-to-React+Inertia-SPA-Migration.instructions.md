---
applyTo: '**'
---
# Laravel → React + Inertia SPA Migration Instructions

## Goal
Convert the existing native Laravel Blade-based application into an SPA using **React + Inertia.js**, keeping backend logic intact and migrating the frontend gradually and safely.

---

## Project Structure 
- **`SPA-unilink/`** – New Laravel + React + Inertia.js SPA version.  
- **`SPA-unilink/original-unilink/`** – Existing full Laravel project (reference only). 
- **Do not modify `SPA-unilink/original-unilink/`**; use it only as a source of truth for UI/UX, routes, and backend behavior.

---

## Main Instructions
1. Convert the application **feature-by-feature**. Each feature must be fully functional before moving on.  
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
2. **Do not convert** anything inside:
    - `resources/views/auth/`
    - Default Laravel auth templates  
3. Ensure all existing routes still work via:
    ```php
    return Inertia::render(...)
    ```  
4. Maintain full compatibility with existing:
    - Policies  
    - Middleware  
    - Form requests  
    - Validation rules  
    - Permissions  
    - Backend logic  
5. Always ensure:
    - No page refreshes on navigation  
    - All links use `<Link>` from Inertia  
    - All forms use Inertia form helpers (`useForm`)  
6. Every migrated page must:
    - Look visually consistent with the original  
    - Behave the same or better  
    - Avoid UX regressions  
7. Keep file organization consistent:
    - Pages → `resources/js/Pages`  
    - Components → `resources/js/Components`  
    - Layouts → `resources/js/Layouts`  
    - Shared logic → `resources/js/hooks` or `resources/js/utils`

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
- Keep CSRF intact via Laravel’s session-based auth.  
- Avoid exposing sensitive data to the frontend through Inertia props.
