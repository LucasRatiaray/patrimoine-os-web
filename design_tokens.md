# UI Design Tokens Reference

This document provides a quick reference for the design system tokens configured for the **Gestion des Biens** application. All variables are available in the global CSS scope and support dynamic theme switching (Clair / Sombre) automatically.

## Colors

| Token Name | CSS Variable | Light HEX | Dark HEX | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Brand Primary** | `var(--color-brand)` | `#4F46E5` | `#6366F1` | Primary actions, links, headers highlights |
| **Brand Hover** | `var(--color-brand-hover)` | `#4338CA` | `#4F46E5` | Hover states for primary actions |
| **Brand Background** | `var(--color-brand-bg)` | `#EEF2FF` | `#1E1B4B` | Subtle alerts, active menu items, tag background |
| **Success** | `var(--color-success)` | `#10B981` | `#34D399` | Status tags (Libre, Payé), increase indicators |
| **Success Bg** | `var(--color-success-bg)` | `#ECFDF5` | `#064E3B` | Background for success indicators |
| **Warning** | `var(--color-warning)` | `#F59E0B` | `#FBBF24` | Status tags (En visite, En retard) |
| **Warning Bg** | `var(--color-warning-bg)` | `#FEF3C7` | `#78350F` | Background for warnings |
| **Danger** | `var(--color-danger)` | `#EF4444` | `#F87171` | Status tags (Impayé, Vendu, Alertes) |
| **Danger Bg** | `var(--color-danger-bg)` | `#FEF2F2` | `#7F1D1D` | Background for danger alerts |
| **Info** | `var(--color-info)` | `#3B82F6` | `#60A5FA` | Secondary active indicators, Info banners |
| **Info Bg** | `var(--color-info-bg)` | `#EFF6FF` | `#1E3A8A` | Info background |
| **Page Bg** | `var(--color-bg-page)` | `#F3F4F6` | `#0B0F19` | Main layout/body background |
| **Card Bg** | `var(--color-bg-card)` | `#FFFFFF` | `#151E2E` | Card containers, navigation headers |
| **Text Primary** | `var(--color-text-primary)` | `#111827` | `#F9FAFB` | Main headings, title text |
| **Text Secondary** | `var(--color-text-secondary)` | `#4B5563` | `#D1D5DB` | Paragraphs, regular content text |
| **Text Muted** | `var(--color-text-muted)` | `#9CA3AF` | `#6B7280` | Labels, placeholders, footnotes |
| **Border** | `var(--color-border)` | `#E5E7EB` | `#243049` | Divider lines, inputs, container borders |

---

## Typography

- **Primary Font Family**: `'Plus Jakarta Sans', 'Inter', system-ui, sans-serif`
- **Font Sizes**:
  - `var(--font-size-xs)`: `0.75rem` (12px)
  - `var(--font-size-sm)`: `0.875rem` (14px)
  - `var(--font-size-base)`: `1rem` (16px)
  - `var(--font-size-lg)`: `1.125rem` (18px)
  - `var(--font-size-xl)`: `1.25rem` (20px)
  - `var(--font-size-2xl)`: `1.5rem` (24px)
  - `var(--font-size-3xl)`: `1.875rem` (30px)
  - `var(--font-size-4xl)`: `2.25rem` (36px)
- **Font Weights**:
  - Normal: `var(--font-weight-normal)` (400)
  - Medium: `var(--font-weight-medium)` (500)
  - Semibold: `var(--font-weight-semibold)` (600)
  - Bold: `var(--font-weight-bold)` (700)

---

## Spacing Grid

- `var(--spacing-xs)`: `0.25rem` (4px)
- `var(--spacing-sm)`: `0.5rem` (8px)
- `var(--spacing-md)`: `1rem` (16px)
- `var(--spacing-lg)`: `1.5rem` (24px)
- `var(--spacing-xl)`: `2rem` (32px)
- `var(--spacing-2xl)`: `3rem` (48px)

---

## Usage in CSS / React Styled Components

To use a variable in a style sheet or in inline styles:

```css
.card {
  background-color: var(--color-bg-card);
  padding: var(--spacing-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--color-shadow);
}

.title {
  font-family: var(--font-primary);
  font-size: var(--font-size-2xl);
  color: var(--color-text-primary);
  margin-bottom: var(--spacing-sm);
}
```
