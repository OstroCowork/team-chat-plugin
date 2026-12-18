'use strict';

const { TeamGroupStore } = require('./TeamGroupStore.js');

/**
 * TeamLifecycleBridge - Connects live OstroCowork orchestration & direct-chat events
 * to the session's MS Teams group chat (automatic group creation, live typing indicators,
 * chronological handoff messages through `team.message.exchange`).
 */
class TeamLifecycleBridge {
  constructor(context, store, broadcastUpdate) {
    this.context = context;
    this.store = store;
    this.broadcastUpdate = broadcastUpdate;
    this.workerRunMessages = new Set();
  }

  attach() {
    const events = this.context.events;

    events.on('direct.chat.started', (payload) => {
      void this.onDirectChatStarted(payload || {});
    });

    events.on('ai.loop.worker.started', (payload) => {
      void this.onWorkerStarted(payload || {});
    });

    events.on('ai.loop.worker.finished', (payload) => {
      void this.onWorkerFinished(payload || {});
    });

    events.on('ai.loop.completed', (payload) => {
      void this.onLoopCompleted(payload || {});
    });

    events.on('ai.loop.aborted', (payload) => {
      const convId = String((payload && (payload.taskId || payload.conversationId)) || '');
      if (!convId) return;
      this.store.clearAllTyping(convId);
      void this.broadcastUpdate(convId);
    });

    events.on('ai.loop.error', (payload) => {
      const convId = String((payload && (payload.taskId || payload.conversationId)) || '');
      if (!convId) return;
      this.store.clearAllTyping(convId);
      void this.broadcastUpdate(convId);
    });

    events.on('conversation.deleted', (payload) => {
      const convId = String((payload && payload.conversationId) || '').trim();
      if (convId) this.store.clearConversationMemory(convId);
    });

    events.on('project.deleted', (payload) => {
      const list = Array.isArray(payload && payload.conversationIds) ? payload.conversationIds : [];
      for (const cid of list) this.store.clearConversationMemory(String(cid || '').trim());
    });
  }

  async onDirectChatStarted(payload) {
    const convId = String(payload.conversationId || payload.taskId || '').trim();
    if (!convId) return;

    const snap = await this.store.ensureSessionGroup({
      conversationId: convId,
      orchestratorId: payload.orchestratorId || 'direct',
      projectName: payload.projectName || '',
      workspacePath: payload.workspacePath || '',
      lock: true,
    });

    const userText = String(payload.userContent || '').trim();
    if (userText) {
      const defaultLead = TeamGroupStore.pickLeadAgent(snap.members);
      await this.dispatchTeamExchange({
        conversationId: convId,
        messageId: payload.messageId,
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
        recipient: defaultLead
          ? { id: defaultLead.agentId, name: defaultLead.displayName, humanName: defaultLead.humanName, kind: 'agent' }
          : 'team',
        rawContent: userText,
        source: 'main.chat.user',
      });
    }

    if (snap.orchestratorId === 'direct') {
      const primary = snap.members.find((m) => m.kind === 'agent');
      if (primary) {
        this.store.setTyping(convId, {
          key: `direct::${primary.agentId}`,
          agentId: primary.agentId,
          humanName: primary.humanName,
          displayName: primary.displayName,
          role: primary.role,
        }, true);
      }
    }

    await this.broadcastUpdate(convId);
  }

  async onWorkerStarted(payload) {
    const convId = String(payload.taskId || payload.conversationId || '').trim();
    if (!convId) return;
    if (payload.messageId) {
      this.workerRunMessages.add(String(payload.messageId));
    }
    await this.store.ensureSessionGroup({ conversationId: convId, lock: true });
    this.store.setTyping(
      convId,
      {
        key: payload.laneId || `${payload.stageId || 'stage'}::${payload.agentId || payload.agentName}`,
        agentId: payload.agentId || 'agent',
        displayName: payload.agentName || 'Teammate',
        role: payload.stageName || '',
      },
      true
    );
    await this.broadcastUpdate(convId);
  }

  async onWorkerFinished(payload) {
    const convId = String(payload.taskId || payload.conversationId || '').trim();
    if (!convId) return;
    const typingKey = payload.laneId || `${payload.stageId || 'stage'}::${payload.agentId || payload.agentName}`;
    this.store.setTyping(convId, { key: typingKey }, false);

    const rawContent = String(payload.content || '').trim();
    if (!rawContent || rawContent === '_Stopped by user (canceled)._' || payload.status === 'canceled') {
      await this.broadcastUpdate(convId);
      return;
    }

    const snap = await this.store.getSnapshot(convId);
    const agentName = String(payload.agentName || 'Teammate');
    const humanName = agentName.split('·')[0].trim() || agentName;
    const role = agentName.includes('·')
      ? agentName.split('·')[1].trim()
      : String(payload.stageName || '');

    const nextTeammate = this.findDownstreamTeammate(snap.members, payload.agentId, payload.stageId);

    await this.dispatchTeamExchange({
      conversationId: convId,
      messageId: payload.messageId,
      stageId: payload.stageId,
      laneId: payload.laneId,
      workspacePath: snap.workspacePath,
      orchestratorId: snap.orchestratorId,
      sender: {
        id: String(payload.agentId || humanName),
        name: agentName,
        humanName,
        role,
        stageId: String(payload.stageId || ''),
        kind: 'agent',
      },
      recipient: nextTeammate
        ? { id: nextTeammate.agentId, name: nextTeammate.displayName, humanName: nextTeammate.humanName, kind: 'agent' }
        : 'team',
      rawContent,
      stageName: String(payload.stageName || role),
      source: 'orchestrator.worker.finished',
    });
  }

  async onLoopCompleted(payload) {
    const convId = String(payload.taskId || payload.conversationId || '').trim();
    if (!convId) return;
    this.store.clearAllTyping(convId);

    const msgId = String(payload.messageId || '');
    const hadStageWorkers = msgId && this.workerRunMessages.has(msgId);
    if (msgId) this.workerRunMessages.delete(msgId);

    const rawContent = String(payload.content || '').trim();
    if (!hadStageWorkers && rawContent && rawContent !== '_Stopped by user (canceled)._') {
      const snap = await this.store.getSnapshot(convId);
      const primary = snap.members.find((m) => m.kind === 'agent') || {
        agentId: 'main',
        humanName: 'Ostro',
        displayName: 'Ostro · Lead Engineer',
        role: 'Lead Engineer',
      };
      await this.dispatchTeamExchange({
        conversationId: convId,
        messageId: msgId,
        workspacePath: snap.workspacePath,
        orchestratorId: snap.orchestratorId,
        sender: {
          id: primary.agentId,
          name: primary.displayName,
          humanName: primary.humanName,
          role: primary.role,
          kind: 'agent',
        },
        recipient: 'team',
        rawContent,
        stageName: primary.role,
        source: 'direct.loop.completed',
      });
      return;
    }

    await this.broadcastUpdate(convId);
  }

  findDownstreamTeammate(members, currentAgentId, currentStageId) {
    const agents = (members || []).filter((m) => m.kind === 'agent');
    if (agents.length <= 1) return null;
    const idx = agents.findIndex(
      (m) => m.agentId === currentAgentId || (currentStageId && m.stageId === currentStageId)
    );
    if (idx < 0 || idx + 1 >= agents.length) return null;
    for (let next = idx + 1; next < agents.length; next += 1) {
      if (agents[next].stageId !== currentStageId) return agents[next];
    }
    return null;
  }

  async dispatchTeamExchange(params) {
    if (!this.context.pipelines || typeof this.context.pipelines.executeExchange !== 'function') return null;
    return this.context.pipelines.executeExchange(
      'team.message.exchange',
      {
        pipelineId: 'team.message.exchange',
        conversationId: params.conversationId,
        messageId: params.messageId,
        stageId: params.stageId,
        laneId: params.laneId,
        workspacePath: params.workspacePath,
        orchestratorId: params.orchestratorId,
        sender: params.sender,
        recipient: params.recipient || 'team',
        request: {
          conversationId: params.conversationId,
          rawContent: params.rawContent,
          shortSummary: params.shortSummary,
          longObservation: params.longObservation,
          stageName: params.stageName || '',
          recipient: params.recipient || 'team',
          source: params.source || 'team',
        },
        response: { delivered: false },
        shortSummary: params.shortSummary,
        longObservation: params.longObservation,
        cards: params.cards || [],
      },
      async (ex) => ({
        ...ex,
        response: { delivered: true },
      })
    );
  }
}

module.exports = { TeamLifecycleBridge };
