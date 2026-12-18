'use strict';

const manifest = require('./package.json');
const { TeamGroupStore } = require('./src/TeamGroupStore.js');
const { TeamLifecycleBridge } = require('./src/TeamLifecycleBridge.js');

/**
 * team-chat-plugin
 * MS Teams-style session group chat (1 session = 1 locked orchestrator team group)
 * with live typing indicators, chronological dual-response messages (`shortSummary` + `longObservation`),
 * member roster, agent tool (`team_post_message`), context hydration, and interactive popup replies.
 */
class TeamChatPlugin {
  constructor() {
    this.context = null;
    this.store = null;
    this.bridge = null;
  }

  async activate(context) {
    this.context = context;
    this.store = new TeamGroupStore(context);
    this.bridge = new TeamLifecycleBridge(context, this.store, (convId) => this.broadcastSnapshot(convId));
    this.bridge.attach();

    context.services.provide('team.chat', {
      getSessionGroup: (args) => this.store.ensureSessionGroup(args || {}),
      sendUserMessage: (args) => this.handleUserPopupMessage(args || {}),
      postAgentMessage: (args) => this.handleAgentToolPost(args || {}),
      setTyping: (convId, member, isTyping) => {
        const list = this.store.setTyping(convId, member, isTyping);
        void this.broadcastSnapshot(convId);
        return list;
      },
    });

    // Observe & persist every message passing through the 5-stage `team.message.exchange` Onion pipeline
    context.pipelines.register('team.message.exchange', {
      id: 'team-chat.persist-and-broadcast',
      stage: 'observe',
      priority: 90,
      handle: async (exchange, next) => {
        const saved = await this.store.appendExchangeMessage(exchange);
        const out = await next(exchange);
        if (saved) {
          out.response = { ...(out.response || {}), delivered: true, messageId: saved.id, seq: saved.seq };
          await this.broadcastSnapshot(saved.conversationId);
        }
        return out;
      },
    });

    // Hydrate recent Team Chat coordination messages into active agent runs (`<team_group_chat>`)
    context.pipelines.register('context.assemble', {
      id: 'team-chat.hydrate-team-context',
      priority: 35,
      handle: async (ctx, next) => {
        if (ctx && ctx.phase === 'hydrate_team_chat' && ctx.conversationId) {
          const messages = await this.store.loadMessages(ctx.conversationId, 14);
          if (messages.length > 0) {
            const recent = messages.slice(-10);
            const lines = recent.map((m) => {
              const roleTag = m.senderRole ? ` (${m.senderRole})` : '';
              const toTag = m.recipient && m.recipient !== 'team' ? ` -> @${m.recipient}` : '';
              return `[#${m.seq}] ${m.senderName}${roleTag}${toTag}: ${m.shortSummary}`;
            });
            ctx.teamChatSnapshot = lines.join('\n').slice(0, Number(ctx.maxChars) || 1800);
          }
        }
        return next(ctx);
      },
    });

    // Register `agent_callable` tool so agents can proactively message teammates mid-loop
    if (context.tools && typeof context.tools.registerAgentTool === 'function') {
      context.tools.registerAgentTool({
        name: 'team_post_message',
        description:
          'Post a concise teammate coordination message to the active session MS Teams group chat (with optional detailed technical observation).',
        parameters: {
          type: 'object',
          properties: {
            to: { type: 'string', description: 'Optional teammate human name to @mention (e.g. "Sakshi", "Omkar", or "team").' },
            shortSummary: { type: 'string', description: 'Concise 1-2 sentence realistic teammate update for the chat bubble.' },
            longObservation: { type: 'string', description: 'Detailed technical findings, contracts, or file notes.' },
          },
          required: ['shortSummary'],
        },
        execute: async (args, meta) => {
          const convId = String((meta && meta.taskId) || args.conversationId || '').trim();
          if (!convId) return { ok: false, error: 'No active session conversationId.' };
          const res = await this.handleAgentToolPost({
            conversationId: convId,
            messageId: meta && meta.messageId,
            to: args.to,
            shortSummary: args.shortSummary,
            longObservation: args.longObservation,
          });
          return { ok: true, delivered: Boolean(res) };
        },
      });
    }

    if (context.prompts && typeof context.prompts.registerInstruction === 'function') {
      context.prompts.registerInstruction(
        'Session Team Chat: Review `<team_group_chat>` when present for user or teammate directives, and keep stage handoffs concise and clear.'
      );
    }

    context.commands.registerCommand('team-chat.getSessionGroup', async (args) => {
      return this.store.getSnapshot(String((args && args.conversationId) || '').trim(), args || {});
    });

    context.commands.registerCommand('team-chat.ensureSession', async (args) => {
      const snap = await this.store.ensureSessionGroup(args || {});
      if (snap.conversationId) await this.broadcastSnapshot(snap.conversationId);
      return snap;
    });

    context.commands.registerCommand('team-chat.sendUserMessage', async (args) => {
      return this.handleUserPopupMessage(args || {});
    });

    context.commands.registerCommand('team-chat.postAgentMessage', async (args) => {
      return this.handleAgentToolPost(args || {});
    });

    context.commands.registerCommand('team-chat.setTyping', async (args) => {
      const p = args || {};
      this.store.setTyping(p.conversationId, p.member, Boolean(p.isTyping));
      await this.broadcastSnapshot(p.conversationId);
      return { ok: true };
    });
  }

  async handleAgentToolPost(args) {
    const convId = String(args.conversationId || '').trim();
    if (!convId) return null;
    const snap = await this.store.getSnapshot(convId);
    const senderMember = snap.members.find(
      (m) => m.kind === 'agent' && (m.agentId === args.agentId || m.humanName === args.senderName)
    ) || snap.members.find((m) => m.kind === 'agent') || {
      agentId: 'main',
      humanName: 'Teammate',
      displayName: 'Teammate',
      role: 'Engineer',
    };

    return this.bridge.dispatchTeamExchange({
      conversationId: convId,
      messageId: args.messageId,
      workspacePath: snap.workspacePath,
      orchestratorId: snap.orchestratorId,
      sender: {
        id: senderMember.agentId,
        name: senderMember.displayName,
        humanName: senderMember.humanName,
        role: senderMember.role,
        kind: 'agent',
      },
      recipient: args.to || 'team',
      rawContent: String(args.longObservation || args.shortSummary || ''),
      shortSummary: String(args.shortSummary || ''),
      longObservation: String(args.longObservation || args.shortSummary || ''),
      stageName: senderMember.role,
      source: 'tool.team_post_message',
    });
  }

  async handleUserPopupMessage(args) {
    const convId = String(args.conversationId || '').trim();
    const text = String(args.text || '').trim();
    if (!convId || !text) {
      return { ok: false, error: 'conversationId and message text are required.' };
    }

    const snap = await this.store.ensureSessionGroup({
      conversationId: convId,
      orchestratorId: args.orchestratorId || 'direct',
      projectName: args.projectName || '',
      workspacePath: args.workspacePath || '',
      lock: true,
    });

    const targetMember = this.pickRespondingTeammate(snap.members, text, args.mentionAgentId);

    await this.bridge.dispatchTeamExchange({
      conversationId: convId,
      workspacePath: snap.workspacePath,
      orchestratorId: snap.orchestratorId,
      sender: {
        id: 'user',
        name: 'You',
        humanName: 'You',
        role: 'Product Owner',
        avatarColor: '#0ea5e9',
        kind: 'user',
      },
      recipient: targetMember
        ? { id: targetMember.agentId, name: targetMember.displayName, humanName: targetMember.humanName, kind: 'agent' }
        : 'team',
      rawContent: text,
      shortSummary: text,
      longObservation: text,
      source: 'popup.user.message',
    });

    this.context.events.emit('team.chat.user.message', {
      conversationId: convId,
      text,
      targetAgentId: targetMember ? targetMember.agentId : '',
    });

    // Trigger realistic in-character teammate reply asynchronously so the user's message renders instantly!
    if (targetMember && args.skipAutoReply !== true) {
      void this.generateTeammatePopupReply(convId, snap, targetMember, text, args);
    }

    return {
      ok: true,
      snapshot: await this.store.getSnapshot(convId),
    };
  }

  async generateTeammatePopupReply(convId, snap, member, latestUserText, args) {
    const completeSvc = this.context.services && this.context.services.consume('ai.team.complete');
    if (!completeSvc || typeof completeSvc.generateReply !== 'function') return;

    const typingKey = `popup-reply::${member.agentId}`;
    this.store.setTyping(
      convId,
      {
        key: typingKey,
        agentId: member.agentId,
        humanName: member.humanName,
        displayName: member.displayName,
        role: member.role,
      },
      true
    );
    await this.broadcastSnapshot(convId);

    try {
      const historyMsgs = await this.store.loadMessages(convId, 16);
      const chatTurns = historyMsgs.slice(-10).map((m) => ({
        role: m.senderKind === 'user' ? 'user' : 'assistant',
        content:
          m.senderKind === 'user'
            ? m.shortSummary
            : `[${m.senderName} · ${m.senderRole}]: ${m.shortSummary}`,
      }));
      if (chatTurns.length === 0 || chatTurns[chatTurns.length - 1].role !== 'user') {
        chatTurns.push({ role: 'user', content: latestUserText });
      }
      chatTurns.push({
        role: 'user',
        content:
          `Reply in-character as ${member.humanName} (${member.role}) in the session's MS Teams group chat. ` +
          `Put a natural 1-2 sentence teammate reply first, then write ---DETAILS--- followed by your structured technical observation/notes.`,
      });

      const reply = await completeSvc.generateReply({
        conversationId: convId,
        workspacePath: snap.workspacePath,
        agentId: member.agentId,
        displayName: member.displayName,
        role: member.role,
        provider: args.provider || '',
        model: args.model || '',
        messages: chatTurns,
      });

      this.store.setTyping(convId, { key: typingKey }, false);

      if (reply && reply.ok && reply.content) {
        await this.bridge.dispatchTeamExchange({
          conversationId: convId,
          workspacePath: snap.workspacePath,
          orchestratorId: snap.orchestratorId,
          sender: {
            id: member.agentId,
            name: member.displayName,
            humanName: member.humanName,
            role: member.role,
            kind: 'agent',
          },
          recipient: { id: 'user', name: 'You', humanName: 'You', kind: 'user' },
          rawContent: reply.content,
          stageName: member.role,
          source: 'popup.agent.reply',
        });
      } else {
        await this.broadcastSnapshot(convId);
      }
    } catch {
      this.store.setTyping(convId, { key: typingKey }, false);
      await this.broadcastSnapshot(convId);
    }
  }

  pickRespondingTeammate(members, text, explicitAgentId) {
    const agents = (members || []).filter((m) => m.kind === 'agent');
    if (agents.length === 0) return null;
    if (explicitAgentId) {
      const exact = agents.find((m) => m.agentId === explicitAgentId || m.humanName === explicitAgentId);
      if (exact) return exact;
    }
    const lower = String(text || '').toLowerCase();
    for (const m of agents) {
      if (lower.includes(`@${m.humanName.toLowerCase()}`)) return m;
    }
    // No @mention needed: automatically route to the Team Lead (falling back to Architect / Main)
    return TeamGroupStore.pickLeadAgent(agents);
  }

  async broadcastSnapshot(convId) {
    if (!convId || !this.context) return;
    const snapshot = await this.store.getSnapshot(convId);
    this.context.events.emit('team.chat.updated', snapshot);
  }

  deactivate() {
    this.context = null;
  }
}

const instance = new TeamChatPlugin();

module.exports = {
  getManifest: () => manifest,
  activate: (ctx) => instance.activate(ctx),
  deactivate: () => instance.deactivate(),
  TeamGroupStore,
  TeamLifecycleBridge,
};
