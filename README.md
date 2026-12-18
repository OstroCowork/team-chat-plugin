# MS Teams Session Group Chat (`team-chat-plugin`)

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/version-v1.0.0-green.svg)](./CHANGELOG.md)
[![Type](https://img.shields.io/badge/type-plugins-purple.svg)](https://marketplace.ostrojs.com/plugins/team-chat-plugin)
[![Category](https://img.shields.io/badge/category-collaboration-orange.svg)](https://marketplace.ostrojs.com/plugins/team-chat-plugin)

> Microsoft Teams-style per-session group chat in the Ostro Cowork topbar tray (`28×28` icon-only tray button). Automatically creates **1 locked team group per chat session** from the session's assigned orchestrator, tracks chronological inter-agent communication (`shortSummary` + expandable `longObservation`), renders live **"who is typing..."** indicators, exposes the session member roster (`👥`), and lets users and teammates chat and coordinate directly inside the tray popup.

- **Marketplace**: [https://marketplace.ostrojs.com/plugins/team-chat-plugin](https://marketplace.ostrojs.com/plugins/team-chat-plugin)
- **Repository**: [https://github.com/OstroCowork/team-chat-plugin](https://github.com/OstroCowork/team-chat-plugin)

---

## Key Capabilities

- **1 Session = 1 Group Direct in Tray (`chat.topbar.pill`)**: Creates the team group automatically when a chat session starts (workspace project or direct mode) and locks the session orchestrator. Clicking the `28×28` icon-only tray button opens that session's group chat directly (bound to `?teamChat=open|roster` so reloads retain exact UI state).
- **Chronological First-Sent Message Feed**: Persists every message in `plugin_team_chat_plugin__messages` with monotonic `seq` ordering (`seq ASC, created_at ASC`).
- **Live MS Teams Typing Presence**: Displays real-time animated typing indicators (`"Sakshi (Engineering Team Lead) is typing..."`, `"Omkar and Sumit are typing..."`) as agents think, run tools, or compose popup replies.
- **Dual-Response Integration (`team-message-formatter-plugin`)**: Renders the conversational `shortSummary` in the chat bubble and provides an expandable **View Detailed Observation** card for `longObservation`, plus interactive `cards[]` injected by any Onion pipeline plugin (e.g., Jira ticket access/comment/details).
- **Bidirectional User & Agent Coordination**: Users can `@mention` and message teammates directly inside the popup for in-character replies, while active orchestration stages receive `<team_group_chat>` context via `context.assemble` (`phase: 'hydrate_team_chat'`) and can post mid-loop updates via `team_post_message`.

---

## Files

| File | Responsibility |
| :--- | :--- |
| [`package.json`](./package.json) | Canonical `plugins` manifest (`v1.0.0`), tray contribution, pipelines, commands, and `team-message-formatter-plugin` dependency. |
| [`migrations/001_team_group_chat.sql`](./migrations/001_team_group_chat.sql) | Reversible `-- @up` / `-- @down` schema for `groups`, `members`, and `messages`. |
| [`extension.js`](./extension.js) | Activates `team.chat` service, `team.message.exchange` observer, `context.assemble` hydrator, `team_post_message` tool, and popup reply handler. |
| [`src/TeamGroupStore.js`](./src/TeamGroupStore.js) | SQLite repository + monotonic `seq` allocator + live typing state tracker. |
| [`src/TeamLifecycleBridge.js`](./src/TeamLifecycleBridge.js) | Subscribes to `direct.chat.started` and `ai.loop.worker.*` / `ai.loop.*` events. |
| [`ui.tsx`](./ui.tsx) / [`ui.js`](./ui.js) | Modular React `chat.topbar.pill` MS Teams tray button and group chat popup. |

---

## License

Licensed under the **Apache License, Version 2.0** — Copyright © 2026 Amar Kumar Singh & OstroCowork Contributors.
