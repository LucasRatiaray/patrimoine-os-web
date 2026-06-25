import { type HTMLAttributes, forwardRef } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ hoverable = false, className, style, children, ...props }, ref) => {
    const cardStyle: React.CSSProperties = {
      backgroundColor: 'var(--color-bg-card)',
      border: '1px solid var(--color-border)',
      borderRadius: 'var(--radius-lg)',
      padding: 'var(--spacing-lg)',
      boxShadow: 'var(--color-shadow)',
      transition:
        'transform var(--transition-normal), box-shadow var(--transition-normal), background-color var(--transition-normal), border-color var(--transition-normal)',
      fontFamily: 'var(--font-primary)',
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--spacing-md)',
      outline: 'none',
    };

    return (
      <div
        ref={ref}
        style={{ ...cardStyle, ...style }}
        className={`ui-card ${hoverable ? 'ui-card-hoverable' : ''} ${className || ''}`}
        tabIndex={hoverable ? 0 : undefined}
        {...props}
      >
        {children}
      </div>
    );
  },
);

Card.displayName = 'Card';

export const CardHeader = ({
  className,
  style,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--spacing-xs)',
        borderBottom: '1px solid var(--color-border)',
        paddingBottom: 'var(--spacing-sm)',
        ...style,
      }}
      className={`ui-card-header ${className || ''}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardTitle = ({
  className,
  style,
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) => {
  return (
    <h3
      style={{
        margin: 0,
        fontSize: 'var(--font-size-xl)',
        fontWeight: 'var(--font-weight-semibold)',
        color: 'var(--color-text-primary)',
        ...style,
      }}
      className={`ui-card-title ${className || ''}`}
      {...props}
    >
      {children}
    </h3>
  );
};

export const CardBody = ({
  className,
  style,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      style={{
        fontSize: 'var(--font-size-sm)',
        color: 'var(--color-text-secondary)',
        lineHeight: 1.6,
        ...style,
      }}
      className={`ui-card-body ${className || ''}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardFooter = ({
  className,
  style,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 'var(--spacing-sm)',
        borderTop: '1px solid var(--color-border)',
        paddingTop: 'var(--spacing-sm)',
        ...style,
      }}
      className={`ui-card-footer ${className || ''}`}
      {...props}
    >
      {children}
    </div>
  );
};
