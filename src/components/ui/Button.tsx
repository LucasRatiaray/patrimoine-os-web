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
      fontFamily: 'var(--font-primary)',
      fontWeight: 'var(--font-weight-semibold)',
      borderRadius: 'var(--radius-md)',
      border: '1px solid transparent',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.6 : 1,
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
      secondary: {
        backgroundColor: 'var(--color-brand-bg)',
        color: 'var(--color-brand)',
      },
      outline: {
        backgroundColor: 'transparent',
        borderColor: 'var(--color-border)',
        color: 'var(--color-text-primary)',
      },
      danger: {
        backgroundColor: 'var(--color-danger)',
        color: 'var(--color-on-danger)',
      },
      ghost: {
        backgroundColor: 'transparent',
        color: 'var(--color-text-secondary)',
      },
    };

    const sizeStyles: Record<string, React.CSSProperties> = {
      sm: {
        padding: 'var(--spacing-xs) var(--spacing-sm)',
        fontSize: 'var(--font-size-xs)',
      },
      md: {
        padding: 'var(--spacing-sm) var(--spacing-md)',
        fontSize: 'var(--font-size-sm)',
      },
      lg: {
        padding: 'var(--spacing-md) var(--spacing-lg)',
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
