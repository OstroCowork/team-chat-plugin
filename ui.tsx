import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TeamChatHeaderAndRoster, TeamsGroupIcon } from './src/TeamChatHeaderAndRoster';
import { TeamMessageBubbleList } from './src/TeamMessageBubbleList';
import { TeamTypingAndComposer } from './src/TeamTypingAndComposer';
import {
  getBridgeApi,
  readTeamUrlMeta,
  updateHashParams,
  type SessionGroupSnapshot,
  type TeamCardAction,
  type TeamMemberDTO,
} from './src/teamChatTypes';

export const slot = 'chat.topbar.pill';
export const title = 'Team Chat';
export const order = 18;

const EMPTY_SNAPSHOT: SessionGroupSnapshot = {
  conversationId: '',
  orchestratorId: 'direct',
  orchestratorName: 'Direct',
  projectName: '',
  workspacePath: '',
  locked: false,
  members: [],
  messages: [],
  typingMembers: [],
};

export default function TeamSessionGroupTrayPill() {
  const [urlMeta, setUrlMeta] = useState(() => readTeamUrlMeta());
  const [snapshot, setSnapshot] = useState<SessionGroupSnapshot>(EMPTY_SNAPSHOT);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const open = urlMeta.teamChatMode === 'open' || urlMeta.teamChatMode === 'roster';
  const rosterOpen = urlMeta.teamChatMode === 'roster';

  const setOpenMode = useCallback((mode: '' | 'open' | 'roster') => {
    updateHashParams({ teamChat: mode });
    setUrlMeta(readTeamUrlMeta());
  }, []);

  const refreshGroup = useCallback(async () => {
    const api = getBridgeApi();
    const meta = readTeamUrlMeta();
    if (!api?.executePluginCommand) return;
    const cmd = meta.taskId ? 'team-chat.ensureSession' : 'team-chat.getSessionGroup';
    const res = (await api
      .executePluginCommand(cmd, {
        conversationId: meta.taskId,
        orchestratorId: meta.orchestratorId,
        projectName: meta.projectName,
        workspacePath: meta.workspacePath,
        lock: Boolean(meta.taskId),
      })
      .catch(() => null)) as SessionGroupSnapshot | null;
    if (res && typeof res === 'object' && Array.isArray(res.members)) {
      setSnapshot(res);
    }
  }, []);

  useEffect(() => {
    const sync = (): void => {
      const next = readTeamUrlMeta();
      setUrlMeta((prev) =>
        prev.taskId === next.taskId &&
        prev.orchestratorId === next.orchestratorId &&
        prev.projectName === next.projectName &&
        prev.teamChatMode === next.teamChatMode
          ? prev
          : next
      );
    };
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    const timer = window.setInterval(sync, 700);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    void refreshGroup();
  }, [urlMeta.taskId, urlMeta.orchestratorId, urlMeta.projectName, refreshGroup]);

  useEffect(() => {
    const api = getBridgeApi();
    if (!api?.onEvent) return undefined;
    return api.onEvent((ev) => {
      if (ev.topic === 'team.chat.updated' && ev.payload && typeof ev.payload === 'object') {
        const incoming = ev.payload as SessionGroupSnapshot;
        const currentTask = readTeamUrlMeta().taskId;
        if (incoming.conversationId && incoming.conversationId === currentTask) {
          setSnapshot(incoming);
        }
      }
    });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent): void => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpenMode('');
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpenMode('');
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open, setOpenMode]);

  const handleSend = async (): Promise<void> => {
    const text = draft.trim();
    const api = getBridgeApi();
    if (!text || !api?.executePluginCommand) return;
    setSending(true);
    setDraft('');
    try {
      const meta = readTeamUrlMeta();
      let convId = meta.taskId;
      if (!convId) {
        convId = `chat-${Date.now()}`;
        const now = Date.now();
        const esc = (s: string) => String(s || '').replace(/'/g, "''");
        await api.dbQuery?.(
          `INSERT INTO conversation (id, project_name, workspace_path, orchestrator_id, title, provider, model, effort, status, created_at, updated_at)
           VALUES ('${esc(convId)}', '${esc(meta.projectName || 'No Project')}', '${esc(meta.workspacePath)}', '${esc(meta.orchestratorId)}', '${esc(text.slice(0, 60))}', '${esc(meta.provider)}', '${esc(meta.model)}', 'Medium', 'active', ${now}, ${now})
           ON CONFLICT(id) DO NOTHING;`
        );
        updateHashParams({ taskId: convId, orchestrator: meta.orchestratorId });
        setUrlMeta(readTeamUrlMeta());
      }
      const res = (await api.executePluginCommand('team-chat.sendUserMessage', {
        conversationId: convId,
        text,
        orchestratorId: meta.orchestratorId,
        projectName: meta.projectName,
        workspacePath: meta.workspacePath,
        provider: meta.provider,
        model: meta.model,
      })) as { ok?: boolean; snapshot?: SessionGroupSnapshot } | null;
      if (res?.snapshot) setSnapshot(res.snapshot);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleMentionMember = (member: TeamMemberDTO): void => {
    const token = `@${member.humanName} `;
    setDraft((cur) => (cur.includes(`@${member.humanName}`) ? cur : `${token}${cur}`));
    setOpenMode('open');
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  const handleRunCardAction = (action: TeamCardAction): void => {
    if (!action.command) return;
    void getBridgeApi()?.executePluginCommand?.(action.command, action.args || {});
  };

  const anyoneTyping = snapshot.typingMembers.length > 0;

  return (
    <div ref={wrapRef} className="relative">
      {/* Strictly 28x28 Icon-Only Tray Button (AGENTS.md Law 6: zero inline numbers or text on tray pill) */}
      <button
        type="button"
        onClick={() => setOpenMode(open ? '' : 'open')}
        aria-label="Session Team Group Chat"
        title={
          anyoneTyping
            ? `Session Team Chat — ${snapshot.typingMembers.map((t) => t.humanName).join(', ')} typing...`
            : 'Session Team Group Chat'
        }
        className={`relative flex h-7 w-7 items-center justify-center rounded-lg border transition ${
          open
            ? 'border-indigo-400/70 bg-indigo-500/20 text-indigo-200'
            : 'border-[#2c2d37] bg-[#21222a] text-slate-300 hover:border-indigo-400/50 hover:text-white'
        }`}
      >
        <TeamsGroupIcon className="h-4 w-4 text-indigo-400" />
        {anyoneTyping && (
          <span
            style={{
              position: 'absolute',
              right: 3,
              top: 3,
              width: 6,
              height: 6,
              borderRadius: '50%',
              backgroundColor: '#f59e0b',
              boxShadow: '0 0 6px #f59e0b',
            }}
          />
        )}
      </button>

      {open && (
        <div
          style={{
            width: 440,
            backgroundColor: 'var(--ostro-surface, #1e1f26)',
            borderColor: 'var(--ostro-border, #343644)',
            color: 'var(--ostro-text, #e2e8f0)',
            overflow: 'hidden',
          }}
          className="absolute right-0 top-9 z-50 rounded-2xl border text-xs shadow-2xl"
        >
          <TeamChatHeaderAndRoster
            snapshot={snapshot}
            rosterOpen={rosterOpen}
            onToggleRoster={() => setOpenMode(rosterOpen ? 'open' : 'roster')}
            onMentionMember={handleMentionMember}
            onClose={() => setOpenMode('')}
          />
          <TeamMessageBubbleList messages={snapshot.messages} onRunCardAction={handleRunCardAction} />
          <TeamTypingAndComposer
            typingMembers={snapshot.typingMembers}
            members={snapshot.members}
            draft={draft}
            setDraft={setDraft}
            sending={sending}
            onSend={() => void handleSend()}
            inputRef={inputRef}
          />
        </div>
      )}
    </div>
  );
}
