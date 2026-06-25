import { type InputHTMLAttributes, forwardRef, useId } from 'react';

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
      fontSize: 'var(--font-size-xs)',
      fontWeight: 'var(--font-weight-semibold)',
      color: error ? 'var(--color-danger)' : 'var(--color-text-secondary)',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      userSelect: 'none',
    };

    const inputStyle: React.CSSProperties = {
      padding: 'var(--spacing-sm) var(--spacing-md)',
      fontSize: 'var(--font-size-sm)',
      fontFamily: 'var(--font-primary)',
      color: 'var(--color-text-primary)',
      backgroundColor: disabled ? 'var(--color-bg-page)' : 'var(--color-bg-card)',
      border: '1px solid',
      borderColor: error ? 'var(--color-danger)' : 'var(--color-border)',
      borderRadius: 'var(--radius-md)',
      outline: 'none',
      transition: 'all var(--transition-fast)',
      cursor: disabled ? 'not-allowed' : 'text',
      opacity: disabled ? 0.8 : 1,
    };

    const errorStyle: React.CSSProperties = {
      fontSize: 'var(--font-size-xs)',
      color: 'var(--color-danger)',
      fontWeight: 'var(--font-weight-medium)',
      marginTop: '2px',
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
            ⚠️ {error}
          </span>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
