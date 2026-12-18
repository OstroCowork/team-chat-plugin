import React from 'react';
import { initialsOf, type TeamMemberDTO, type TypingMemberDTO } from './teamChatTypes';

interface TypingAndComposerProps {
  readonly typingMembers: ReadonlyArray<TypingMemberDTO>;
  readonly members: ReadonlyArray<TeamMemberDTO>;
  readonly draft: string;
  readonly setDraft: (next: string) => void;
  readonly sending: boolean;
  readonly onSend: () => void;
  readonly inputRef: React.RefObject<HTMLInputElement | null>;
}

function formatTypingSentence(list: ReadonlyArray<TypingMemberDTO>): string {
  if (list.length === 0) return '';
  if (list.length === 1) {
    const first = list[0];
    return first.role ? `${first.humanName} (${first.role}) is typing...` : `${first.humanName} is typing...`;
  }
  if (list.length === 2) {
    return `${list[0].humanName} and ${list[1].humanName} are typing...`;
  }
  return `${list[0].humanName}, ${list[1].humanName} and ${list.length - 2} more are typing...`;
}

export const TeamTypingAndComposer: React.FC<TypingAndComposerProps> = ({
  typingMembers,
  members,
  draft,
  setDraft,
  sending,
  onSend,
  inputRef,
}) => {
  const agentMembers = members.filter((m) => m.kind === 'agent');
  const autoLead =
    agentMembers.find((m) => /^team[-_]?lead/i.test(m.agentId) || /\bteam\s*lead\b|engineering.*lead/i.test(m.role)) ||
    agentMembers.find((m) => /architect/i.test(m.role)) ||
    agentMembers[0];

  return (
    <div style={{ borderTop: '1px solid var(--ostro-border, #313341)', backgroundColor: 'var(--ostro-elevated, rgba(22, 23, 29, 0.9))' }}>
      {typingMembers.length > 0 && (
        <div
          aria-live="polite"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 14px',
            backgroundColor: 'var(--ostro-hover-bg, rgba(99, 102, 241, 0.09))',
            borderBottom: '1px solid var(--ostro-border, rgba(99, 102, 241, 0.2))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {typingMembers.slice(0, 3).map((t, idx) => (
              <span
                key={t.key}
                style={{
                  width: 18,
                  height: 18,
                  marginLeft: idx === 0 ? 0 : -5,
                  borderRadius: '50%',
                  backgroundColor: t.avatarColor || '#6366f1',
                  color: '#ffffff',
                  fontSize: 8.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1.5px solid var(--ostro-surface, #1e1f24)',
                }}
              >
                {initialsOf(t.humanName)}
              </span>
            ))}
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--ostro-accent, #a5b4fc)', opacity: 0.95 }} />
            <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--ostro-accent, #818cf8)', opacity: 0.7 }} />
            <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--ostro-accent, #6366f1)', opacity: 0.45 }} />
          </span>
          <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--ostro-text, #c7d2fe)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {formatTypingSentence(typingMembers)}
          </span>
        </div>
      )}

      {agentMembers.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: '6px 12px 2px 12px',
            overflowX: 'auto',
          }}
        >
          {agentMembers.slice(0, 6).map((m) => (
            <button
              key={m.agentId}
              type="button"
              onClick={() => {
                const token = `@${m.humanName} `;
                const next = draft.includes(`@${m.humanName}`) ? draft : `${token}${draft}`;
                setDraft(next);
                inputRef.current?.focus();
              }}
              style={{
                fontSize: 10,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: 999,
                border: '1px solid var(--ostro-border, #313444)',
                backgroundColor: 'var(--ostro-surface, #232530)',
                color: 'var(--ostro-text, #cbd5e1)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
              title={m.role}
            >
              @{m.humanName}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend();
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px 10px 12px',
        }}
      >
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={autoLead ? `Message ${autoLead.humanName} (Team Lead) automatically, or @teammate...` : 'Message session team...'}
          style={{
            flex: 1,
            height: 33,
            borderRadius: 9,
            border: '1px solid var(--ostro-border, #343746)',
            backgroundColor: 'var(--ostro-input-bg, #232530)',
            color: 'var(--ostro-text, #f8fafc)',
            padding: '0 11px',
            fontSize: 12,
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={!draft.trim() || sending}
          aria-label="Send to Team Chat"
          title="Send message"
          style={{
            width: 33,
            height: 33,
            borderRadius: 9,
            border: 'none',
            backgroundColor: !draft.trim() || sending ? 'var(--ostro-border, #2d2f3b)' : 'var(--ostro-accent, #6366f1)',
            color: !draft.trim() || sending ? 'var(--ostro-muted, #64748b)' : 'var(--ostro-accent-text, #ffffff)',
            cursor: !draft.trim() || sending ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        </button>
      </form>
    </div>
  );
};
