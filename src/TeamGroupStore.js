'use strict';

const GROUPS_TABLE = 'plugin_team_chat_plugin__groups';
const MEMBERS_TABLE = 'plugin_team_chat_plugin__members';
const MESSAGES_TABLE = 'plugin_team_chat_plugin__messages';

const AVATAR_PALETTE = [
  '#6366f1',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
];

const TYPING_TTL_MS = 180_000;

/**
 * TeamGroupStore - SQLite-backed 1-session-1-group repository + live MS Teams typing tracker.
 * Enforces monotonic `seq` ordering per `conversationId` so messages are always chronological.
 */
class TeamGroupStore {
  constructor(context) {
    this.context = context;
    this.seqByConv = new Map();
    this.typingByConv = new Map();
    this.recordedExchangeIds = new Set();
  }

  pickColor(seed, kind) {
    if (kind === 'user') return '#0ea5e9';
    let h = 2166136261;
    const s = String(seed || 'agent');
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return AVATAR_PALETTE[(h >>> 0) % AVATAR_PALETTE.length];
  }

  async ensureSessionGroup(params = {}) {
    const convId = String(params.conversationId || '').trim();
    const requestedOrch = String(params.orchestratorId || 'direct').trim() || 'direct';
    const projectName = String(params.projectName || '').trim();
    const workspacePath = String(params.workspacePath || '').trim();

    const rosterSvc = this.context.services && this.context.services.consume('ai.team.roster');

    if (!convId) {
      const preview = rosterSvc
        ? await rosterSvc.resolveSessionRoster({ conversationId: '', orchestratorId: requestedOrch })
        : { orchestratorId: requestedOrch, locked: false, members: this.fallbackRoster() };
      const members = (preview.members || []).map((m, idx) => this.normalizeMember('', m, idx));
      return {
        conversationId: '',
        orchestratorId: preview.orchestratorId || requestedOrch,
        orchestratorName: this.prettyOrchestratorName(preview.orchestratorId || requestedOrch),
        projectName,
        workspacePath,
        locked: false,
        members,
        messages: [],
        typingMembers: [],
      };
    }

    const existingRows = await this.context.db.select(GROUPS_TABLE, { conversation_id: convId }, 1);
    const existing = Array.isArray(existingRows) && existingRows[0] ? existingRows[0] : null;
    const effectiveOrch = existing && existing.locked
      ? String(existing.orchestrator_id || requestedOrch)
      : requestedOrch;

    let members = await this.loadMembers(convId);
    if (!existing || members.length === 0) {
      const resolved = rosterSvc
        ? await rosterSvc.resolveSessionRoster({ conversationId: convId, orchestratorId: effectiveOrch })
        : { orchestratorId: effectiveOrch, locked: true, members: this.fallbackRoster() };
      const finalOrch = String(resolved.orchestratorId || effectiveOrch || 'direct');
      const now = Date.now();
      await this.context.db.upsert(GROUPS_TABLE, {
        conversation_id: convId,
        orchestrator_id: finalOrch,
        orchestrator_name: this.prettyOrchestratorName(finalOrch),
        project_name: projectName || (existing ? String(existing.project_name || '') : ''),
        workspace_path: workspacePath || (existing ? String(existing.workspace_path || '') : ''),
        locked: params.lock === false && !existing ? 0 : 1,
        created_at: existing ? Number(existing.created_at || now) : now,
        updated_at: now,
      });

      const rawMembers = Array.isArray(resolved.members) && resolved.members.length > 0
        ? resolved.members
        : this.fallbackRoster();
      members = [];
      for (let idx = 0; idx < rawMembers.length; idx += 1) {
        const norm = this.normalizeMember(convId, rawMembers[idx], idx);
        await this.context.db.upsert(MEMBERS_TABLE, {
          id: norm.rowId,
          conversation_id: convId,
          agent_id: norm.agentId,
          human_name: norm.humanName,
          display_name: norm.displayName,
          role: norm.role,
          stage_id: norm.stageId || '',
          stage_name: norm.stageName || '',
          kind: norm.kind,
          avatar_color: norm.avatarColor,
          sort_order: idx,
        });
        members.push(norm);
      }
    }

    return this.getSnapshot(convId, { orchestratorId: effectiveOrch, projectName, workspacePath });
  }

  async getSnapshot(convId, fallbackMeta = {}) {
    if (!convId) return this.ensureSessionGroup(fallbackMeta);
    const groupRows = await this.context.db.select(GROUPS_TABLE, { conversation_id: convId }, 1);
    const grp = Array.isArray(groupRows) && groupRows[0] ? groupRows[0] : null;
    if (!grp) {
      return this.ensureSessionGroup({ ...fallbackMeta, conversationId: convId });
    }
    const [members, messages] = await Promise.all([
      this.loadMembers(convId),
      this.loadMessages(convId),
    ]);
    return {
      conversationId: convId,
      orchestratorId: String(grp.orchestrator_id || 'direct'),
      orchestratorName: String(grp.orchestrator_name || this.prettyOrchestratorName(grp.orchestrator_id)),
      projectName: String(grp.project_name || fallbackMeta.projectName || ''),
      workspacePath: String(grp.workspace_path || fallbackMeta.workspacePath || ''),
      locked: Number(grp.locked ?? 1) === 1,
      members,
      messages,
      typingMembers: this.getTypingMembers(convId),
    };
  }

  async loadMembers(convId) {
    const rows = await this.context.db.select(MEMBERS_TABLE, { conversation_id: convId }, 100);
    if (!Array.isArray(rows)) return [];
    return rows
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
      .map((r, idx) => ({
        rowId: String(r.id),
        id: String(r.agent_id || r.id),
        agentId: String(r.agent_id || r.id),
        humanName: String(r.human_name || 'Teammate'),
        displayName: String(r.display_name || r.human_name || 'Teammate'),
        role: String(r.role || ''),
        stageId: String(r.stage_id || ''),
        stageName: String(r.stage_name || ''),
        kind: String(r.kind || 'agent'),
        avatarColor: String(r.avatar_color || this.pickColor(r.agent_id, r.kind)),
        sortOrder: Number(r.sort_order ?? idx),
      }));
  }

  async loadMessages(convId, limit = 250) {
    const rows = await this.context.db.select(MESSAGES_TABLE, { conversation_id: convId }, limit);
    if (!Array.isArray(rows)) return [];
    const sorted = rows.sort((a, b) => {
      const seqDiff = Number(a.seq || 0) - Number(b.seq || 0);
      if (seqDiff !== 0) return seqDiff;
      return Number(a.created_at || 0) - Number(b.created_at || 0);
    });
    const maxSeq = sorted.reduce((acc, r) => Math.max(acc, Number(r.seq || 0)), 0);
    if (maxSeq > (this.seqByConv.get(convId) || 0)) {
      this.seqByConv.set(convId, maxSeq);
    }
    return sorted.map((r) => ({
      id: String(r.id),
      conversationId: String(r.conversation_id),
      seq: Number(r.seq || 0),
      senderId: String(r.sender_id || 'agent'),
      senderName: String(r.sender_name || 'Teammate'),
      senderRole: String(r.sender_role || ''),
      senderKind: String(r.sender_kind || 'agent'),
      senderColor: String(r.sender_color || this.pickColor(r.sender_id, r.sender_kind)),
      recipient: String(r.recipient || 'team'),
      shortSummary: String(r.short_summary || ''),
      longObservation: String(r.long_observation || ''),
      cards: this.safeJsonParse(r.cards_json, []),
      meta: this.safeJsonParse(r.meta_json, {}),
      createdAt: Number(r.created_at || Date.now()),
    }));
  }

  async nextSeq(convId) {
    if (!this.seqByConv.has(convId)) {
      await this.loadMessages(convId, 250);
    }
    const next = (this.seqByConv.get(convId) || 0) + 1;
    this.seqByConv.set(convId, next);
    return next;
  }

  async appendExchangeMessage(exchange) {
    const convId = String(exchange.conversationId || '').trim();
    if (!convId) return null;
    if (exchange.exchangeId && this.recordedExchangeIds.has(exchange.exchangeId)) {
      return null;
    }
    if (exchange.exchangeId) this.recordedExchangeIds.add(exchange.exchangeId);

    const seq = await this.nextSeq(convId);
    const sender = exchange.sender || { id: 'agent', name: 'Teammate', kind: 'agent' };
    const humanName = String(sender.humanName || String(sender.name || 'Teammate').split('·')[0].trim() || 'Teammate');
    const role = String(sender.role || (String(sender.name || '').includes('·') ? String(sender.name).split('·')[1].trim() : ''));
    const kind = String(sender.kind || 'agent');
    const color = String(sender.avatarColor || this.pickColor(sender.id || humanName, kind));
    const recipientLabel = !exchange.recipient || exchange.recipient === 'team'
      ? 'team'
      : typeof exchange.recipient === 'string'
        ? exchange.recipient
        : (exchange.recipient.humanName || exchange.recipient.name || 'team');

    const msgId = `tmsg-${convId}-${seq}-${Date.now().toString(36)}`;
    const now = Date.now();
    const shortSummary = String(exchange.shortSummary || '').trim() || 'Shared an update.';
    const longObservation = String(exchange.longObservation || shortSummary).trim();
    const cards = Array.isArray(exchange.cards) ? exchange.cards : [];
    const meta = {
      stageId: exchange.stageId || '',
      mutations: Array.isArray(exchange.mutations) ? exchange.mutations : [],
      ...(exchange.bag || {}),
    };

    await this.context.db.upsert(MESSAGES_TABLE, {
      id: msgId,
      conversation_id: convId,
      seq,
      sender_id: String(sender.id || 'agent'),
      sender_name: humanName,
      sender_role: role,
      sender_kind: kind,
      sender_color: color,
      recipient: String(recipientLabel),
      short_summary: shortSummary,
      long_observation: longObservation,
      cards_json: JSON.stringify(cards),
      meta_json: JSON.stringify(meta),
      created_at: now,
    });

    return {
      id: msgId,
      conversationId: convId,
      seq,
      senderId: String(sender.id || 'agent'),
      senderName: humanName,
      senderRole: role,
      senderKind: kind,
      senderColor: color,
      recipient: String(recipientLabel),
      shortSummary,
      longObservation,
      cards,
      meta,
      createdAt: now,
    };
  }

  setTyping(convId, member, isTyping) {
    if (!convId || !member) return this.getTypingMembers(convId);
    let map = this.typingByConv.get(convId);
    if (!map) {
      map = new Map();
      this.typingByConv.set(convId, map);
    }
    const key = String(member.key || member.laneId || member.agentId || member.id || member.humanName || 'agent');
    if (isTyping) {
      const rawName = String(member.humanName || member.displayName || member.name || 'Teammate');
      const human = rawName.split('·')[0].trim() || rawName;
      const role = String(member.role || (rawName.includes('·') ? rawName.split('·')[1].trim() : ''));
      map.set(key, {
        key,
        agentId: String(member.agentId || member.id || key),
        humanName: human,
        displayName: role ? `${human} · ${role}` : human,
        role,
        avatarColor: this.pickColor(member.agentId || human, 'agent'),
        startedAt: Date.now(),
      });
    } else {
      map.delete(key);
    }
    return this.getTypingMembers(convId);
  }

  clearAllTyping(convId) {
    if (!convId) return [];
    this.typingByConv.delete(convId);
    return [];
  }

  clearConversationMemory(convId) {
    if (!convId) return;
    this.typingByConv.delete(convId);
    this.seqByConv.delete(convId);
  }

  static pickLeadAgent(members) {
    const agents = (members || []).filter((m) => m && m.kind === 'agent');
    if (agents.length === 0) return null;
    return (
      agents.find((m) => /^team[-_]?lead/i.test(String(m.agentId || '')) || /\bteam\s*lead\b|engineering.*lead|tech.*lead/i.test(String(m.role || ''))) ||
      agents.find((m) => /architect/i.test(`${m.role || ''} ${m.agentId || ''}`)) ||
      agents.find((m) => /\bmain\b/i.test(`${m.role || ''} ${m.agentId || ''}`)) ||
      agents[0]
    );
  }

  getTypingMembers(convId) {
    const map = this.typingByConv.get(convId);
    if (!map) return [];
    const now = Date.now();
    const active = [];
    const seenNames = new Set();
    for (const [k, item] of map.entries()) {
      if (now - item.startedAt > TYPING_TTL_MS) {
        map.delete(k);
        continue;
      }
      if (seenNames.has(item.humanName)) continue;
      seenNames.add(item.humanName);
      active.push(item);
    }
    return active;
  }

  normalizeMember(convId, raw, idx) {
    const agentId = String(raw.agentId || raw.id || `member-${idx}`);
    const kind = raw.kind === 'user' ? 'user' : 'agent';
    const humanName = String(raw.humanName || String(raw.displayName || agentId).split('·')[0].trim() || 'Teammate');
    const role = String(raw.role || '');
    return {
      rowId: `${convId || 'preview'}::${agentId}::${idx}`,
      id: agentId,
      agentId,
      humanName,
      displayName: String(raw.displayName || (role ? `${humanName} · ${role}` : humanName)),
      role,
      stageId: String(raw.stageId || ''),
      stageName: String(raw.stageName || ''),
      kind,
      avatarColor: this.pickColor(agentId, kind),
      sortOrder: idx,
    };
  }

  fallbackRoster() {
    return [
      { id: 'user', agentId: 'user', humanName: 'You', displayName: 'You', role: 'Product Owner', kind: 'user' },
      { id: 'main', agentId: 'main', humanName: 'Ostro', displayName: 'Ostro · Lead Engineer', role: 'Lead Engineer', kind: 'agent' },
    ];
  }

  prettyOrchestratorName(orchId) {
    const clean = String(orchId || 'direct').trim();
    if (!clean || clean === 'direct') return 'Direct';
    return clean
      .split(/[-_]+/)
      .map((w) => (w.length <= 2 ? w.toUpperCase() : `${w[0].toUpperCase()}${w.slice(1)}`))
      .join(' ');
  }

  safeJsonParse(raw, fallback) {
    try {
      return typeof raw === 'string' && raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
}

module.exports = { TeamGroupStore };
