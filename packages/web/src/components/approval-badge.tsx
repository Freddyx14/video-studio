import type { Approval } from '@contentskills/api-schema';

const LABELS: Record<Approval['state'], { label: string; tone: 'ok' | 'todo' }> = {
  approved: { label: 'Aprobado', tone: 'ok' },
  editing: { label: 'Aprobado', tone: 'ok' },
  changed: { label: 'Cambió: necesita tu aprobación', tone: 'todo' },
  none: { label: 'Necesita tu aprobación', tone: 'todo' },
};

/** The storyboard page's status pill: green when done, pink when it waits on the user. */
export function ApprovalBadge({ approval, valid = true, made = false }: { approval: Approval; valid?: boolean; made?: boolean }) {
  if (made) {
    return (
      <span className="cs-pill" data-tone="ok">
        Listo para ver
      </span>
    );
  }
  if (!valid && !approval.approved) {
    return (
      <span className="cs-pill" data-tone="wait">
        Borrador
      </span>
    );
  }
  const { label, tone } = LABELS[approval.state];
  return (
    <span className="cs-pill" data-tone={tone}>
      {label}
    </span>
  );
}
