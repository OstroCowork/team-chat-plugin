import React from 'react';
import { initialsOf, type SessionGroupSnapshot, type TeamMemberDTO } from './teamChatTypes';

export function TeamsGroupIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a3.5 3.5 0 0 0-2.7-3.4" />
      <path d="M15.5 3.7a3.5 3.5 0 0 1 0 6.6" />
    </svg>
  );
}

interface HeaderProps {
  readonly snapshot: SessionGroupSnapshot;
  readonly rosterOpen: boolean;
  readonly onToggleRoster: () => void;
  readonly onMentionMember: (member: TeamMemberDTO) => void;
  readonly onClose: () => void;
}

export const TeamChatHeaderAndRoster: React.FC<HeaderProps> = ({
  snapshot,
  rosterOpen,
  onToggleRoster,
  onMentionMember,
  onClose,
}) => {
  const typingIds = new Set(snapshot.typingMembers.map((t) => t.agentId));
  const titleLabel = snapshot.projectName
    ? `${snapshot.projectName} · Session Team`
    : 'Session Team Group';

  return (
    <div style={{ borderBottom: '1px solid var(--ostro-border, #313341)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '11px 14px',
          background: 'linear-gradient(180deg, rgba(99,102,241,0.12) 0%, rgba(30,31,36,0) 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              backgroundColor: 'rgba(99, 102, 241, 0.2)',
              border: '1px solid rgba(129, 140, 248, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#a5b4fc',
              flexShrink: 0,
            }}
          >
            <TeamsGroupIcon className="h-4 w-4" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {titleLabel}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span
                title={snapshot.locked ? 'Orchestrator locked for this session' : 'Locks automatically when chat starts'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '1px 6px',
                  borderRadius: 999,
                  backgroundColor: snapshot.locked ? 'rgba(245, 158, 11, 0.14)' : 'rgba(56, 189, 248, 0.14)',
                  color: snapshot.locked ? '#fcd34d' : '#7dd3fc',
                  border: snapshot.locked ? '1px solid rgba(245, 158, 11, 0.32)' : '1px solid rgba(56, 189, 248, 0.3)',
                }}
              >
                {snapshot.locked ? '🔒' : '●'} {snapshot.orchestratorId || 'direct'}
              </span>
              <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                {snapshot.members.length} members
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            onClick={onToggleRoster}
            aria-label="Team Members"
            title="View team members & @mention"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              height: 28,
              padding: '0 9px',
              borderRadius: 8,
              border: rosterOpen ? '1px solid rgba(129, 140, 248, 0.65)' : '1px solid #343644',
              backgroundColor: rosterOpen ? 'rgba(99, 102, 241, 0.22)' : '#262730',
              color: rosterOpen ? '#c7d2fe' : '#cbd5e1',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <TeamsGroupIcon className="h-3.5 w-3.5" />
            <span>{snapshot.members.length}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Team Chat"
            title="Close"
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              border: '1px solid transparent',
              backgroundColor: 'transparent',
              color: '#94a3b8',
              cursor: 'pointer',
              fontSize: 14,
              lineHeight: 1,
            }}
          >
            ✕
          </button>
        </div>
      </div>

      {rosterOpen && (
        <div
          style={{
            maxHeight: 175,
            overflowY: 'auto',
            padding: '8px 12px',
            backgroundColor: 'rgba(18, 19, 24, 0.72)',
            borderTop: '1px solid #2b2d39',
          }}
        >
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#94a3b8', marginBottom: 6 }}>
            Session Team Roster (Click teammate to @mention)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {snapshot.members.map((m) => {
              const isTyping = typingIds.has(m.agentId);
              return (
                <button
                  key={`${m.agentId}-${m.stageId || ''}`}
                  type="button"
                  disabled={m.kind === 'user'}
                  onClick={() => m.kind === 'agent' && onMentionMember(m)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '5px 8px',
                    borderRadius: 8,
                    border: '1px solid #2a2c37',
                    backgroundColor: '#20222a',
                    cursor: m.kind === 'agent' ? 'pointer' : 'default',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <span
                      style={{
                        position: 'relative',
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        backgroundColor: m.avatarColor,
                        color: '#ffffff',
                        fontSize: 10,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {initialsOf(m.humanName)}
                      <span
                        style={{
                          position: 'absolute',
                          right: -1,
                          bottom: -1,
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: isTyping ? '#f59e0b' : '#10b981',
                          border: '1.5px solid #1e1f24',
                        }}
                      />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 600, color: '#f1f5f9' }}>
                        {m.humanName}
                        {m.kind === 'user' ? ' (You)' : ''}
                      </div>
                      <div style={{ fontSize: 10, color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {m.role || m.stageName || 'Team Member'}
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 600, color: isTyping ? '#fbbf24' : '#818cf8', flexShrink: 0 }}>
                    {isTyping ? 'typing...' : m.kind === 'agent' ? `@${m.humanName}` : 'online'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
