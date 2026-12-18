import React, { useEffect, useRef, useState } from 'react';
import { formatTime, initialsOf, type TeamCardAction, type TeamMessageDTO } from './teamChatTypes';

interface MessageListProps {
  readonly messages: ReadonlyArray<TeamMessageDTO>;
  readonly onRunCardAction: (action: TeamCardAction) => void;
}

function renderHighlightedMentions(text: string): React.ReactNode {
  const parts = String(text || '').split(/(@[A-Za-z][A-Za-z0-9_-]*)/g);
  return parts.map((part, idx) =>
    part.startsWith('@') ? (
      <span
        key={idx}
        style={{
          color: 'var(--ostro-accent, #a5b4fc)',
          backgroundColor: 'rgba(99, 102, 241, 0.14)',
          padding: '0 4px',
          borderRadius: 4,
          fontWeight: 600,
        }}
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const TeamMessageBubbleList: React.FC<MessageListProps> = ({ messages, onRunCardAction }) => {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const toggleDetails = (id: string): void => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (messages.length === 0) {
    return (
      <div
        style={{
          height: 300,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
          color: 'var(--ostro-muted, #94a3b8)',
        }}
      >
        <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ostro-text, #e2e8f0)', marginBottom: 4 }}>
          Session Team Channel Ready
        </div>
        <div style={{ fontSize: 11, maxWidth: 320, lineHeight: 1.45 }}>
          Messages appear in chronological first-sent order as teammates coordinate, or send a message below to talk directly with any team member.
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        maxHeight: 350,
        minHeight: 240,
        overflowY: 'auto',
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {messages.map((msg) => {
        const isUser = msg.senderKind === 'user';
        const hasDistinctLong =
          Boolean(msg.longObservation) &&
          msg.longObservation.trim() !== msg.shortSummary.trim() &&
          msg.longObservation.trim().length > msg.shortSummary.trim().length + 12;
        const isExpanded = Boolean(expandedIds[msg.id]);

        return (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              flexDirection: isUser ? 'row-reverse' : 'row',
              alignItems: 'flex-start',
              gap: 9,
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                backgroundColor: msg.senderColor || '#6366f1',
                color: '#ffffff',
                fontSize: 10.5,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: 2,
              }}
              title={msg.senderRole ? `${msg.senderName} · ${msg.senderRole}` : msg.senderName}
            >
              {initialsOf(msg.senderName)}
            </div>

            <div style={{ maxWidth: '84%', minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: isUser ? 'flex-end' : 'flex-start',
                  gap: 6,
                  marginBottom: 3,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--ostro-text, #f1f5f9)' }}>{msg.senderName}</span>
                {msg.senderRole && !isUser && (
                  <span
                    style={{
                      fontSize: 9.5,
                      color: 'var(--ostro-muted, #94a3b8)',
                      backgroundColor: 'var(--ostro-elevated, #272935)',
                      border: '1px solid var(--ostro-border, transparent)',
                      padding: '1px 5px',
                      borderRadius: 4,
                    }}
                  >
                    {msg.senderRole}
                  </span>
                )}
                <span style={{ fontSize: 9.5, color: 'var(--ostro-muted, #64748b)' }}>{formatTime(msg.createdAt)}</span>
              </div>

              <div
                style={{
                  padding: '8px 11px',
                  borderRadius: isUser ? '12px 3px 12px 12px' : '3px 12px 12px 12px',
                  backgroundColor: isUser ? 'var(--ostro-hover-bg, rgba(14, 165, 233, 0.18))' : 'var(--ostro-elevated, #262833)',
                  border: isUser ? '1px solid var(--ostro-accent, rgba(56, 189, 248, 0.35))' : '1px solid var(--ostro-border, #323544)',
                  color: 'var(--ostro-text, #e2e8f0)',
                  fontSize: 12,
                  lineHeight: 1.45,
                  wordBreak: 'break-word',
                }}
              >
                <div>{renderHighlightedMentions(msg.shortSummary)}</div>

                {hasDistinctLong && (
                  <div style={{ marginTop: 6 }}>
                    <button
                      type="button"
                      onClick={() => toggleDetails(msg.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 10.5,
                        fontWeight: 600,
                        color: 'var(--ostro-accent, #7dd3fc)',
                        backgroundColor: 'var(--ostro-surface, rgba(14, 165, 233, 0.1))',
                        border: '1px solid var(--ostro-border, rgba(56, 189, 248, 0.25))',
                        borderRadius: 6,
                        padding: '2px 7px',
                        cursor: 'pointer',
                      }}
                    >
                      <span>{isExpanded ? '▾ Hide Detailed Observation' : '▸ View Detailed Observation'}</span>
                    </button>
                    {isExpanded && (
                      <pre
                        style={{
                          marginTop: 7,
                          padding: '8px 9px',
                          borderRadius: 8,
                          backgroundColor: 'var(--ostro-code-bg, #16171d)',
                          border: '1px solid var(--ostro-border, #2c2f3d)',
                          color: 'var(--ostro-code-text, #cbd5e1)',
                          fontSize: 10.5,
                          lineHeight: 1.45,
                          maxHeight: 220,
                          overflowY: 'auto',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                        }}
                      >
                        {msg.longObservation}
                      </pre>
                    )}
                  </div>
                )}

                {Array.isArray(msg.cards) && msg.cards.length > 0 && (
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {msg.cards.map((card) => (
                      <div
                        key={card.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 8,
                          backgroundColor: 'var(--ostro-surface, #1b1d25)',
                          border: '1px solid var(--ostro-border, #373a4b)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ostro-text, #f8fafc)' }}>{card.title}</span>
                          {card.badge && (
                            <span style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--ostro-accent, #a5b4fc)', backgroundColor: 'var(--ostro-elevated, rgba(99,102,241,0.18))', padding: '1px 6px', borderRadius: 999 }}>
                              {card.badge}
                            </span>
                          )}
                        </div>
                        {card.subtitle && <div style={{ fontSize: 10.5, color: 'var(--ostro-muted, #94a3b8)', marginTop: 2 }}>{card.subtitle}</div>}
                        {card.fields && card.fields.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 5 }}>
                            {card.fields.map((f, i) => (
                              <span key={i} style={{ fontSize: 10, color: 'var(--ostro-text, #cbd5e1)' }}>
                                <strong style={{ color: 'var(--ostro-muted, #94a3b8)' }}>{f.label}:</strong> {f.value}
                              </span>
                            ))}
                          </div>
                        )}
                        {card.actions && card.actions.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 7 }}>
                            {card.actions.map((act) => (
                              <button
                                key={act.id}
                                type="button"
                                onClick={() => onRunCardAction(act)}
                                style={{
                                  fontSize: 10,
                                  fontWeight: 600,
                                  padding: '3px 8px',
                                  borderRadius: 6,
                                  border: '1px solid var(--ostro-accent, rgba(129,140,248,0.4))',
                                  backgroundColor: 'var(--ostro-elevated, rgba(99,102,241,0.18))',
                                  color: 'var(--ostro-text, #e0e7ff)',
                                  cursor: 'pointer',
                                }}
                              >
                                {act.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
};
