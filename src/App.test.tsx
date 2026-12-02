/**
 * App-level UI tests — Tasks 15.1 and 15.2.
 * Network is mocked: `analyzePackage` is replaced, so no fetch happens.
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { DependencyInput, PackageReport } from './types';

vi.mock('../sample/example.package.json?raw', () => ({
  default: JSON.stringify({
    dependencies: { 'dead-pkg': '^1.0.0', 'fine-pkg': '^2.0.0' },
    devDependencies: { 'mystery-pkg': 'github:a/b' },
  }),
}));

const analyzePackage = vi.fn();
vi.mock('./analyze', () => ({
  analyzePackage: (input: DependencyInput) => analyzePackage(input),
}));

import App from './App';

function fakeReport(input: DependencyInput): PackageReport {
  const verdict = input.name.startsWith('dead')
    ? 'DEAD'
    : input.name.startsWith('mystery')
      ? 'UNKNOWN'
      : 'ALIVE';
  return {
    input,
    resolvedVersion: verdict === 'UNKNOWN' ? null : '1.0.0',
    unresolvableReason: verdict === 'UNKNOWN' ? 'git url' : null,
    registry: null,
    vulnerabilities: [],
    lookupError: null,
    vulnCheckUnavailable: false,
    verdict,
    verdictReasons: [verdict === 'DEAD' ? 'deprecated: gone' : verdict === 'UNKNOWN' ? 'git URL cannot be resolved' : 'fine'],
  };
}

beforeEach(() => {
  analyzePackage.mockReset();
  analyzePackage.mockImplementation(async (input: DependencyInput) => fakeReport(input));
});

describe('App input validation (15.1, FR-1.3)', () => {
  it('shows an error for invalid JSON and starts no analysis', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '{ not json' } });
    fireEvent.click(screen.getByRole('button', { name: /dig graves/i }));
    expect(screen.getByRole('alert').textContent).not.toBe('');
    expect(analyzePackage).not.toHaveBeenCalled();
    expect(document.querySelector('.graveyard')).toBeNull();
  });

  it('shows an error when there are no dependencies and starts no analysis', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '{"name":"x"}' } });
    fireEvent.click(screen.getByRole('button', { name: /dig graves/i }));
    expect(screen.getByRole('alert').textContent).not.toBe('');
    expect(analyzePackage).not.toHaveBeenCalled();
  });

  it('"Try an example" analyzes the bundled sample and renders its graves', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /try an example/i }));
    await screen.findByRole('button', { name: 'dead-pkg: dead' });
    expect(analyzePackage).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('alert').textContent).toBe('');
    expect(screen.getByRole('button', { name: 'fine-pkg: alive' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'mystery-pkg: unknown' })).toBeInTheDocument();
  });
});

describe('App epitaph interaction (15.2, FR-5.2, FR-5.3)', () => {
  async function openGraveyard() {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /try an example/i }));
    return screen.findByRole('button', { name: 'dead-pkg: dead' });
  }

  it('opens the epitaph on click and closes it on Escape', async () => {
    const grave = await openGraveyard();
    await waitFor(() => expect(screen.getByText(/dependencies checked/)).toBeInTheDocument());
    fireEvent.click(grave);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('dead-pkg');
    expect(dialog).toHaveTextContent('deprecated: gone');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens via keyboard (Enter and Space) and returns focus on Escape', async () => {
    const user = userEvent.setup();
    const grave = await openGraveyard();
    await waitFor(() => expect(screen.getByText(/dependencies checked/)).toBeInTheDocument());

    grave.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(grave).toHaveFocus();

    await user.keyboard(' ');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
