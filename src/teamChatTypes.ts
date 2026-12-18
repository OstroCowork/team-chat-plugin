export interface TeamMemberDTO {
  readonly id: string;
  readonly agentId: string;
  readonly humanName: string;
  readonly displayName: string;
  readonly role: string;
  readonly stageId?: string;
  readonly stageName?: string;
  readonly kind: 'user' | 'agent';
  readonly avatarColor: string;
}

export interface TeamCardAction {
  readonly id: string;
  readonly label: string;
  readonly command: string;
  readonly args?: Record<string, unknown>;
  readonly variant?: 'primary' | 'secondary' | 'subtle';
}

export interface TeamInteractiveCard {
  readonly id: string;
  readonly kind: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly badge?: string;
  readonly fields?: ReadonlyArray<{ readonly label: string; readonly value: string }>;
  readonly actions?: ReadonlyArray<TeamCardAction>;
}

export interface TeamMessageDTO {
  readonly id: string;
  readonly conversationId: string;
  readonly seq: number;
  readonly senderId: string;
  readonly senderName: string;
  readonly senderRole: string;
  readonly senderKind: 'user' | 'agent' | string;
  readonly senderColor: string;
  readonly recipient: string;
  readonly shortSummary: string;
  readonly longObservation: string;
  readonly cards?: ReadonlyArray<TeamInteractiveCard>;
  readonly createdAt: number;
}

export interface TypingMemberDTO {
  readonly key: string;
  readonly agentId: string;
  readonly humanName: string;
  readonly displayName: string;
  readonly role: string;
  readonly avatarColor: string;
}

export interface SessionGroupSnapshot {
  readonly conversationId: string;
  readonly orchestratorId: string;
  readonly orchestratorName: string;
  readonly projectName: string;
  readonly workspacePath: string;
  readonly locked: boolean;
  readonly members: ReadonlyArray<TeamMemberDTO>;
  readonly messages: ReadonlyArray<TeamMessageDTO>;
  readonly typingMembers: ReadonlyArray<TypingMemberDTO>;
}

export interface TeamBridgeApi {
  dbQuery?: (sql: string) => Promise<{ rows?: Array<Record<string, unknown>> }>;
  executePluginCommand?: (id: string, ...args: unknown[]) => Promise<unknown>;
  onEvent?: (cb: (ev: { topic: string; payload: unknown }) => void) => () => void;
}

export function getBridgeApi(): TeamBridgeApi | undefined {
  return (window as unknown as { electron?: TeamBridgeApi }).electron;
}

export interface TeamUrlMeta {
  readonly taskId: string;
  readonly projectName: string;
  readonly workspacePath: string;
  readonly orchestratorId: string;
  readonly provider: string;
  readonly model: string;
  readonly teamChatMode: '' | 'open' | 'roster';
}

export function readTeamUrlMeta(): TeamUrlMeta {
  const hash = location.hash || '';
  const qIdx = hash.indexOf('?');
  const params = new URLSearchParams(qIdx >= 0 ? hash.slice(qIdx + 1) : '');
  const taskId = params.get('taskId') || '';
  const projectName = params.get('project') || '';
  let orchestratorId = params.get('orchestrator') || '';
  let workspacePath = '';
  try {
    const raw = localStorage.getItem('ostro:projects');
    if (raw && projectName && projectName !== 'No Project') {
      const list = JSON.parse(raw) as Array<{ name?: string; path?: string; root?: string; orchestratorId?: string }>;
      const match = list.find((p) => p.name === projectName);
      workspacePath = match?.path || match?.root || '';
      if (!orchestratorId && match?.orchestratorId) orchestratorId = match.orchestratorId;
    }
    if (!orchestratorId) {
      orchestratorId = localStorage.getItem('ostro:default-orchestrator') || 'direct';
    }
  } catch {
    if (!orchestratorId) orchestratorId = 'direct';
  }
  const rawMode = params.get('teamChat') || '';
  const teamChatMode: '' | 'open' | 'roster' =
    rawMode === 'roster' ? 'roster' : rawMode === 'open' ? 'open' : '';

  return {
    taskId,
    projectName: projectName === 'No Project' ? '' : projectName,
    workspacePath,
    orchestratorId: orchestratorId || 'direct',
    provider: params.get('provider') || '',
    model: params.get('model') || '',
    teamChatMode,
  };
}

export function updateHashParams(patch: Record<string, string>): void {
  const hash = location.hash || '#/';
  const qIdx = hash.indexOf('?');
  const base = qIdx >= 0 ? hash.slice(0, qIdx) : '#/';
  const params = new URLSearchParams(qIdx >= 0 ? hash.slice(qIdx + 1) : '');
  for (const [k, v] of Object.entries(patch)) {
    if (!v) params.delete(k);
    else params.set(k, v);
  }
  const qs = params.toString();
  location.hash = qs ? `${base}?${qs}` : base;
}

export function initialsOf(name: string): string {
  const clean = String(name || 'T').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export function formatTime(ts: number): string {
  try {
    return new Date(ts || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}
