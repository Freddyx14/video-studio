import type { Approval } from '@contentskills/api-schema';

const LABELS: Record<Approval['state'], { label: string; tone: 'ok' | 'todo' }> = {
  approved: { label: 'Approved', tone: 'ok' },
  editing: { label: 'Approved', tone: 'ok' },
  changed: { label: 'Changed: needs your approval', tone: 'todo' },
  none: { label: 'Needs your approval', tone: 'todo' },
};

/** The storyboard page's status pill: green when done, pink when it waits on the user. */
export function ApprovalBadge({ approval, valid = true, made = false }: { approval: Approval; valid?: boolean; made?: boolean }) {
  if (made) {
    return (
      <span className="cs-pill" data-tone="ok">
        Ready to watch
      </span>
    );
  }
  if (!valid && !approval.approved) {
    return (
      <span className="cs-pill" data-tone="wait">
        Draft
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
