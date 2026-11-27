// Status is a shape plus a word, never colour alone (projector-safe).
export type MarkKind = "filled" | "hollow" | "struck" | "square";

export function StatusMark({ kind, label, tone = "ink" }: { kind: MarkKind; label: string; tone?: "ink" | "leaf" | "red" | "ochre" | "paper" }) {
  return (
    <span className={`status status--${tone}`}>
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        {kind === "filled" && <circle cx="6" cy="6" r="5" fill="currentColor" />}
        {kind === "hollow" && <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />}
        {kind === "struck" && (
          <>
            <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <line x1="1.5" y1="10.5" x2="10.5" y2="1.5" stroke="currentColor" strokeWidth="1.5" />
          </>
        )}
        {kind === "square" && <rect x="1.5" y="1.5" width="9" height="9" fill="currentColor" />}
      </svg>
      {label}
    </span>
  );
}
