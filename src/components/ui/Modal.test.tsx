// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Modal } from './Modal';

describe('Modal', () => {
  afterEach(() => cleanup());

  it('keeps the focus in the field when the parent re-renders', () => {
    // Une fonction onClose différente à chaque rendu, comme dans MainLayout.
    const view = () => (
      <Modal isOpen onClose={() => undefined} title="Mes données">
        <input aria-label="Mot de passe" />
      </Modal>
    );
    const { rerender } = render(view());
    const field = screen.getByLabelText('Mot de passe');
    field.focus();

    rerender(view());

    expect(document.activeElement).toBe(field);
  });

  it('calls the latest onClose on Escape', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(
      <Modal isOpen onClose={first} title="Titre">
        texte
      </Modal>,
    );
    rerender(
      <Modal isOpen onClose={second} title="Titre">
        texte
      </Modal>,
    );

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it('returns the focus to the opening button once closed', () => {
    const view = (isOpen: boolean) => (
      <>
        <button type="button">Ouvrir</button>
        <Modal isOpen={isOpen} onClose={() => undefined} title="Titre">
          texte
        </Modal>
      </>
    );
    const { rerender } = render(view(false));
    const opener = screen.getByRole('button', { name: 'Ouvrir' });
    opener.focus();

    rerender(view(true));
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
    rerender(view(false));

    expect(document.activeElement).toBe(opener);
  });
});
