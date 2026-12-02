/**
 * Epitaph — Task 13.2
 *
 * Modal detail view for one dependency (FR-5.2, FR-5.3).
 * Focus moves into the dialog on open, Tab is trapped inside, Escape closes,
 * and focus returns to the triggering grave on close.
 */

import { useEffect, useId, useRef } from 'react';
import type { PackageReport, Verdict } from '../../types';
import { computeLastPublish } from '../../core/verdict';

export interface EpitaphProps {
  report: PackageReport;
  onClose: () => void;
  /** Element to refocus on close (the grave that opened the dialog). */
  returnFocusTo: HTMLElement | null;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

const SECTION_TITLE: Record<Verdict, string> = {
  DEAD: 'Cause of death',
  DYING: 'Cause of death',
  ALIVE: 'Vital signs',
  UNKNOWN: 'Why unknown',
};

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function Epitaph({ report, onClose, returnFocusTo }: EpitaphProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    closeRef.current?.focus();
    return () => {
      returnFocusTo?.focus();
    };
  }, [returnFocusTo]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onCloseRef.current();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!items || items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const { input, registry, resolvedVersion, vulnerabilities, verdict } = report;
  const lastPublish = registry !== null ? computeLastPublish(registry) : null;
  const latestDeprecation = registry?.deprecated[registry.latestVersion];
  const resolvedDeprecation =
    registry !== null && resolvedVersion !== null ? registry.deprecated[resolvedVersion] : undefined;
  // "Upgrade available" only when the resolved version alone is deprecated (FR-4.3).
  const upgradeAvailable = resolvedDeprecation !== undefined && latestDeprecation === undefined;
  const verdictClass = verdict.toLowerCase();

  return (
    <div className="epitaph-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        className={`epitaph epitaph--${verdictClass}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId} className="epitaph__title">
          {input.name}
        </h2>
        <p className={`epitaph__verdict verdict-${verdictClass}`}>{verdict}</p>

        <dl className="epitaph__facts">
          <dt>Installed range</dt>
          <dd>{input.rawSpecifier}</dd>
          <dt>Resolved version</dt>
          <dd>{resolvedVersion ?? 'not resolved'}</dd>
          {registry !== null && (
            <>
              <dt>Latest version</dt>
              <dd>{registry.latestVersion}</dd>
              <dt>Last publish</dt>
              <dd>{lastPublish !== null ? formatDate(lastPublish) : 'unknown'}</dd>
            </>
          )}
        </dl>

        <section aria-label="Reasons">
          <h3>{SECTION_TITLE[verdict]}</h3>
          <ul>
            {report.verdictReasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>

        {latestDeprecation !== undefined && (
          <p className="epitaph__deprecation">Deprecated (latest): {latestDeprecation}</p>
        )}
        {resolvedDeprecation !== undefined && (
          <p className="epitaph__deprecation">
            Deprecated ({resolvedVersion}): {resolvedDeprecation}
          </p>
        )}
        {upgradeAvailable && <p className="epitaph__note">Upgrade available.</p>}

        {report.vulnCheckUnavailable ? (
          <p className="epitaph__note">Vulnerability check unavailable.</p>
        ) : (
          registry !== null && (
            <section aria-label="Vulnerabilities">
              <h3>Vulnerabilities ({vulnerabilities.length})</h3>
              {vulnerabilities.length > 0 && (
                <ul>
                  {vulnerabilities.map((v) => (
                    <li key={v.id}>
                      <a href={v.url} target="_blank" rel="noopener noreferrer">
                        {v.id}
                      </a>
                      {v.summary ? `: ${v.summary}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        )}

        <button ref={closeRef} type="button" className="epitaph__close" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
