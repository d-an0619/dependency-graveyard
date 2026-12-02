import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Graveyard } from './Graveyard';
import type { PackageReport } from '../../types';

const dying: PackageReport = {
  input: { name: 'old-pkg', rawSpecifier: '^1.0.0', dev: false },
  resolvedVersion: '1.2.0',
  unresolvableReason: null,
  registry: {
    name: 'old-pkg',
    latestVersion: '2.0.0',
    versions: ['1.2.0', '2.0.0'],
    distTags: { latest: '2.0.0' },
    time: { '1.2.0': '2020-01-01T00:00:00Z', '2.0.0': '2024-03-05T00:00:00Z' },
    deprecated: { '1.2.0': 'use v2' },
  },
  vulnerabilities: [{ id: 'GHSA-1', summary: 'Prototype pollution', url: 'https://osv.dev/vulnerability/GHSA-1' }],
  lookupError: null,
  vulnCheckUnavailable: false,
  verdict: 'DYING',
  verdictReasons: ['resolved version has 1 known vulnerability', 'resolved version is deprecated; upgrade available'],
};

const unknown: PackageReport = {
  input: { name: 'gitdep', rawSpecifier: 'github:a/b', dev: false },
  resolvedVersion: null,
  unresolvableReason: 'git url',
  registry: null,
  vulnerabilities: [],
  lookupError: null,
  vulnCheckUnavailable: false,
  verdict: 'UNKNOWN',
  verdictReasons: ['git URL cannot be resolved'],
};

function setup(report: PackageReport) {
  render(<Graveyard inputs={[report.input]} reports={[report]} allDone />);
  const grave = screen.getByRole('button', { name: new RegExp(report.input.name) });
  grave.focus();
  fireEvent.click(grave);
  return grave;
}

describe('Epitaph', () => {
  it('shows all FR-5.2 details for a DYING grave', () => {
    setup(dying);
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.textContent).toContain('^1.0.0');
    expect(dialog.textContent).toContain('1.2.0');
    expect(dialog.textContent).toContain('2.0.0');
    expect(dialog.textContent).toContain('2024-03-05');
    expect(dialog.textContent).toContain('Prototype pollution');
    expect(dialog.textContent).toContain('use v2');
    expect(dialog.textContent).toContain('Upgrade available');
    expect(screen.getByRole('link', { name: 'GHSA-1' }).getAttribute('href')).toContain('osv.dev');
  });

  it('hides latest/publish for UNKNOWN and lists the reason', () => {
    setup(unknown);
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('git URL cannot be resolved');
    expect(dialog.textContent).not.toContain('Latest version');
    expect(dialog.textContent).not.toContain('Last publish');
  });

  it('notes when the vulnerability check is unavailable', () => {
    setup({ ...dying, vulnCheckUnavailable: true });
    expect(screen.getByRole('dialog').textContent).toContain('Vulnerability check unavailable');
  });

  it('moves focus in, closes on Escape, and returns focus to the grave', () => {
    const grave = setup(dying);
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(grave);
  });
});
