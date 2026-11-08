import { type InputHTMLAttributes, forwardRef, useId } from 'react';
import { Icon } from './Icon';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, disabled, className, style, type = 'text', ...props }, ref) => {
    const generatedId = useId();
    const id = props.id || generatedId;
    const errorId = `${id}-error`;

    const containerStyle: React.CSSProperties = {
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--spacing-xs)',
      width: '100%',
      fontFamily: 'var(--font-primary)',
    };

    const combinedContainerStyle = {
      ...containerStyle,
      ...style,
    };

    const labelStyle: React.CSSProperties = {
      fontSize: 'var(--font-size-sm)',
      fontWeight: 'var(--font-weight-semibold)',
      color: 'var(--color-text-primary)',
      userSelect: 'none',
    };

    const inputStyle: React.CSSProperties = {
      minHeight: 'var(--control-md)',
      padding: '0 14px',
      fontSize: '0.9375rem',
      fontFamily: 'var(--font-primary)',
      color: 'var(--color-text-primary)',
      backgroundColor: disabled ? 'var(--color-bg-subtle)' : 'var(--color-bg-card)',
      border: '1px solid',
      borderColor: error ? 'var(--color-danger)' : 'var(--color-border-strong)',
      borderRadius: 'var(--radius-md)',
      outline: 'none',
      transition: 'all var(--transition-fast)',
      cursor: disabled ? 'not-allowed' : 'text',
      opacity: disabled ? 0.8 : 1,
    };

    const errorStyle: React.CSSProperties = {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '6px',
      fontSize: 'var(--font-size-sm)',
      color: 'var(--color-danger)',
      fontWeight: 'var(--font-weight-medium)',
    };

    return (
      <div style={combinedContainerStyle} className="ui-input-container">
        {label && (
          <label htmlFor={id} style={labelStyle} className="ui-input-label">
            {label}
          </label>
        )}
        <input
          id={id}
          ref={ref}
          type={type}
          disabled={disabled}
          style={inputStyle}
          className={`ui-input ${error ? 'ui-input-error' : ''} ${className || ''}`}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
        {error && (
          <span id={errorId} style={errorStyle} className="ui-input-error-msg">
            <Icon name="alert" size={16} style={{ marginTop: '2px', flexShrink: 0 }} />
            {error}
          </span>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
