/**
 * Accessibility checks — Tasks 14.1 / 14.2 (FR-8.1, FR-8.2, FR-8.3).
 */
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Graveyard } from './components/Graveyard';
import themeCss from './theme/theme.css?raw';
import appSource from '../App.tsx?raw';
import type { PackageReport, Verdict } from '../types';

function report(name: string, verdict: Verdict): PackageReport {
  return {
    input: { name, rawSpecifier: '^1.0.0', dev: false },
    resolvedVersion: null,
    unresolvableReason: null,
    registry: null,
    vulnerabilities: [],
    lookupError: null,
    vulnCheckUnavailable: false,
    verdict,
    verdictReasons: [],
  };
}

const verdicts: Verdict[] = ['DEAD', 'DYING', 'ALIVE', 'UNKNOWN'];

describe('FR-8.1 keyboard', () => {
  it('settled graves are native buttons (focusable, Enter/Space activate)', () => {
    const reports = verdicts.map((v) => report(v.toLowerCase(), v));
    render(<Graveyard inputs={reports.map((r) => r.input)} reports={reports} allDone />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(4);
    for (const b of buttons) expect(b.tabIndex).toBe(0);
  });

  it('keeps a focus-visible style that survives forced-colors mode', () => {
    const css = themeCss;
    expect(css).toMatch(/:focus-visible\s*{[^}]*box-shadow/);
    expect(css).not.toMatch(/outline:\s*none/);
  });

  it('skip link targets a focusable #graveyard landmark', () => {
    const app = appSource;
    expect(app).toContain('href="#graveyard"');
    expect(app).toMatch(/<main id="graveyard" tabIndex=\{-1\}/);
  });
});

describe('FR-8.2 verdict not by color alone', () => {
  it('each verdict has a visible text label and a distinct icon shape', () => {
    const reports = verdicts.map((v) => report(v.toLowerCase(), v));
    const { container } = render(
      <Graveyard inputs={reports.map((r) => r.input)} reports={reports} allDone />,
    );
    for (const v of verdicts) {
      expect(screen.getByText(v.toLowerCase(), { selector: '.grave__verdict' })).toBeTruthy();
    }
    const paths = Array.from(container.querySelectorAll('svg path')).map((p) => p.getAttribute('d'));
    expect(new Set(paths).size).toBe(4);
  });
});

describe('FR-8.3 reduced motion', () => {
  it('declares every animation only inside a no-preference media query', () => {
    const css = themeCss;
    // Strip no-preference blocks (one level of nested braces), then look for leftovers.
    const stripped = css
      .replace(/@media \(prefers-reduced-motion: no-preference\)\s*{(?:[^{}]*{[^{}]*})*[^{}]*}/g, '')
      .replace(/@media \(prefers-reduced-motion: reduce\)\s*{(?:[^{}]*{[^{}]*})*[^{}]*}/g, '')
      .replace(/@keyframes\s+[\w-]+\s*{(?:[^{}]*{[^{}]*})*[^{}]*}/g, '');
    expect(stripped).not.toMatch(/animation\s*:/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
  });
});
