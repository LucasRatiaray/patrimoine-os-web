import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export const Modal = ({ isOpen, onClose, title, children, footer }: ModalProps) => {
  const modalRef = useRef<HTMLDivElement>(null);
  // Lue par l'écouteur clavier : une nouvelle fonction onClose à chaque rendu du
  // parent ne doit pas rejouer l'ouverture et voler le focus pendant la saisie.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement as HTMLElement;

    const getFocusableElements = () => {
      if (!modalRef.current) return [];
      return Array.from(
        modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ) as HTMLElement[];
    };

    const focusable = getFocusableElements();
    if (focusable.length > 0) {
      focusable[0].focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }

      if (e.key === 'Tab') {
        const elements = getFocusableElements();
        if (elements.length === 0) return;

        const first = elements[0];
        const last = elements[elements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            last.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === last) {
            first.focus();
            e.preventDefault();
          }
        }
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocus) {
        previousFocus.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const overlayStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(11, 18, 32, 0.55)',
    backdropFilter: 'blur(2px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: 'var(--spacing-md)',
  };

  const modalBoxStyle: React.CSSProperties = {
    backgroundColor: 'var(--color-bg-card)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-xl)',
    maxWidth: '560px',
    width: '100%',
    maxHeight: 'calc(100vh - 2rem)',
    boxShadow: 'var(--shadow-raised)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    animation: 'modal-fade-in var(--transition-normal)',
    fontFamily: 'var(--font-primary)',
  };

  const headerStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 'var(--spacing-md)',
    padding: '20px var(--spacing-lg)',
    borderBottom: '1px solid var(--color-border)',
  };

  const bodyStyle: React.CSSProperties = {
    padding: 'var(--spacing-lg)',
    overflowY: 'auto',
    maxHeight: '70vh',
    fontSize: '0.9375rem',
    color: 'var(--color-text-secondary)',
    lineHeight: 1.6,
  };

  const footerStyle: React.CSSProperties = {
    padding: 'var(--spacing-md) var(--spacing-lg)',
    borderTop: '1px solid var(--color-border)',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 'var(--spacing-sm)',
    flexWrap: 'wrap',
    backgroundColor: 'var(--color-bg-subtle)',
  };

  const closeBtnStyle: React.CSSProperties = {
    background: 'none',
    border: '1px solid transparent',
    color: 'var(--color-text-muted)',
    flexShrink: 0,
    cursor: 'pointer',
    padding: '4px',
    borderRadius: 'var(--radius-sm)',
    lineHeight: 1,
    transition: 'all var(--transition-fast)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
  };

  return (
    <div style={overlayStyle} className="ui-modal-overlay" onClick={onClose}>
      <div
        ref={modalRef}
        style={modalBoxStyle}
        className="ui-modal-box"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ui-modal-title"
      >
        <div style={headerStyle} className="ui-modal-header">
          <h2 id="ui-modal-title" style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={closeBtnStyle}
            className="ui-modal-close"
            aria-label="Fermer la boîte de dialogue"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <div style={bodyStyle} className="ui-modal-body">
          {children}
        </div>

        {footer && (
          <div style={footerStyle} className="ui-modal-footer">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
