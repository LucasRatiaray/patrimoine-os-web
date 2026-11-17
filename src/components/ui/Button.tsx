import { type ButtonHTMLAttributes, forwardRef } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, style, children, disabled, ...props }, ref) => {
    const baseStyle: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 'var(--spacing-sm)',
      fontFamily: 'var(--font-primary)',
      fontWeight: 'var(--font-weight-semibold)',
      lineHeight: 1.2,
      whiteSpace: 'nowrap',
      borderRadius: 'var(--radius-md)',
      border: '1px solid transparent',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.55 : 1,
      pointerEvents: disabled ? 'none' : 'auto',
      transition: 'all var(--transition-fast)',
      outline: 'none',
      userSelect: 'none',
    };

    const variantStyles: Record<string, React.CSSProperties> = {
      primary: {
        backgroundColor: 'var(--color-brand)',
        color: 'var(--color-on-brand)',
      },
      // Bouton secondaire : surface blanche bordée, à la façon des outils financiers.
      secondary: {
        backgroundColor: 'var(--color-bg-card)',
        borderColor: 'var(--color-border-strong)',
        color: 'var(--color-text-primary)',
        boxShadow: 'var(--color-shadow)',
      },
      outline: {
        backgroundColor: 'var(--color-bg-card)',
        borderColor: 'var(--color-border-strong)',
        color: 'var(--color-text-primary)',
      },
      danger: {
        backgroundColor: 'var(--color-danger)',
        color: 'var(--color-on-danger)',
      },
      ghost: {
        backgroundColor: 'transparent',
        color: 'var(--color-text-primary)',
      },
    };

    const sizeStyles: Record<string, React.CSSProperties> = {
      sm: {
        minHeight: 'var(--control-sm)',
        padding: '0 12px',
        fontSize: 'var(--font-size-sm)',
      },
      md: {
        minHeight: 'var(--control-md)',
        padding: '0 18px',
        fontSize: '0.9375rem',
      },
      lg: {
        minHeight: 'var(--control-lg)',
        padding: '0 24px',
        fontSize: 'var(--font-size-base)',
      },
    };

    const combinedStyle = {
      ...baseStyle,
      ...variantStyles[variant],
      ...sizeStyles[size],
      ...style,
    };

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={`ui-button ui-button-${variant} ui-button-${size} ${className || ''}`}
        style={combinedStyle}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
