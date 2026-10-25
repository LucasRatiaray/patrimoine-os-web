// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';
import ErrorBoundary from './ErrorBoundary';

const ProblemChild = ({ shouldThrow }: { shouldThrow: boolean }) => {
  if (shouldThrow) {
    throw new Error('Test crash in child component');
  }
  return <div>Contenu sécurisé sans erreur</div>;
};

describe('ErrorBoundary Component', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders children when no error is thrown', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Contenu sécurisé sans erreur')).toBeDefined();
  });

  it('catches render error and displays error UI', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(
      screen.getByRole('heading', { name: /Une anomalie inattendue est survenue/i }),
    ).toBeDefined();
    expect(screen.getByText(/Test crash in child component/i)).toBeDefined();
    expect(
      screen.getByRole('button', { name: /Rafraîchir la page/i }),
    ).toBeDefined();
  });

  it('reports error to window.Sentry when configured', () => {
    const captureException = vi.fn();
    (window as unknown as { Sentry: unknown }).Sentry = { captureException };

    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>,
    );

    expect(captureException).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ extra: expect.anything() }),
    );

    delete (window as unknown as { Sentry?: unknown }).Sentry;
  });
});
