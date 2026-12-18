var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../../Nodejs/OstroCoworkRegistries/plugins/team-chat-plugin/ui.tsx
var ui_exports = {};
__export(ui_exports, {
  default: () => TeamSessionGroupTrayPill,
  order: () => order,
  slot: () => slot,
  title: () => title
});
module.exports = __toCommonJS(ui_exports);
var import_react2 = require("react");

// ../../Nodejs/OstroCoworkRegistries/plugins/team-chat-plugin/src/teamChatTypes.ts
function getBridgeApi() {
  return window.electron;
}
function readTeamUrlMeta() {
  const hash = location.hash || "";
  const qIdx = hash.indexOf("?");
  const params = new URLSearchParams(qIdx >= 0 ? hash.slice(qIdx + 1) : "");
  const taskId = params.get("taskId") || "";
  const projectName = params.get("project") || "";
  let orchestratorId = params.get("orchestrator") || "";
  let workspacePath = "";
  try {
    const raw = localStorage.getItem("ostro:projects");
    if (raw && projectName && projectName !== "No Project") {
      const list = JSON.parse(raw);
      const match = list.find((p) => p.name === projectName);
      workspacePath = match?.path || match?.root || "";
      if (!orchestratorId && match?.orchestratorId) orchestratorId = match.orchestratorId;
    }
    if (!orchestratorId) {
      orchestratorId = localStorage.getItem("ostro:default-orchestrator") || "direct";
    }
  } catch {
    if (!orchestratorId) orchestratorId = "direct";
  }
  const rawMode = params.get("teamChat") || "";
  const teamChatMode = rawMode === "roster" ? "roster" : rawMode === "open" ? "open" : "";
  return {
    taskId,
    projectName: projectName === "No Project" ? "" : projectName,
    workspacePath,
    orchestratorId: orchestratorId || "direct",
    provider: params.get("provider") || "",
    model: params.get("model") || "",
    teamChatMode
  };
}
function updateHashParams(patch) {
  const hash = location.hash || "#/";
  const qIdx = hash.indexOf("?");
  const base = qIdx >= 0 ? hash.slice(0, qIdx) : "#/";
  const params = new URLSearchParams(qIdx >= 0 ? hash.slice(qIdx + 1) : "");
  for (const [k, v] of Object.entries(patch)) {
    if (!v) params.delete(k);
    else params.set(k, v);
  }
  const qs = params.toString();
  location.hash = qs ? `${base}?${qs}` : base;
}
function initialsOf(name) {
  const clean = String(name || "T").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}
function formatTime(ts) {
  try {
    return new Date(ts || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

// ../../Nodejs/OstroCoworkRegistries/plugins/team-chat-plugin/src/TeamChatHeaderAndRoster.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function TeamsGroupIcon({ className = "h-4 w-4" }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.85", strokeLinecap: "round", strokeLinejoin: "round", className, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "9", cy: "7", r: "3.5" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M22 21v-2a3.5 3.5 0 0 0-2.7-3.4" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M15.5 3.7a3.5 3.5 0 0 1 0 6.6" })
  ] });
}
var TeamChatHeaderAndRoster = ({
  snapshot,
  rosterOpen,
  onToggleRoster,
  onMentionMember,
  onClose
}) => {
  const typingIds = new Set(snapshot.typingMembers.map((t) => t.agentId));
  const titleLabel = snapshot.projectName ? `${snapshot.projectName} \xB7 Session Team` : "Session Team Group";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { borderBottom: "1px solid var(--ostro-border, #313341)" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "11px 14px",
          background: "linear-gradient(180deg, rgba(99,102,241,0.10) 0%, transparent 100%)"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 10, minWidth: 0 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "div",
              {
                style: {
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  backgroundColor: "var(--ostro-elevated, rgba(99, 102, 241, 0.2))",
                  border: "1px solid var(--ostro-accent, rgba(129, 140, 248, 0.45))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--ostro-accent, #a5b4fc)",
                  flexShrink: 0
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamsGroupIcon, { className: "h-4 w-4" })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { minWidth: 0 }, children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", alignItems: "center", gap: 6 }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 13, fontWeight: 600, color: "var(--ostro-text, #f8fafc)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, children: titleLabel }) }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 2 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                  "span",
                  {
                    title: snapshot.locked ? "Orchestrator locked for this session" : "Locks automatically when chat starts",
                    style: {
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      fontSize: 10,
                      fontWeight: 600,
                      padding: "1px 6px",
                      borderRadius: 999,
                      backgroundColor: "var(--ostro-elevated, rgba(245, 158, 11, 0.14))",
                      color: "var(--ostro-accent, #7dd3fc)",
                      border: "1px solid var(--ostro-border, rgba(56, 189, 248, 0.3))"
                    },
                    children: [
                      snapshot.locked ? "\u{1F512}" : "\u25CF",
                      " ",
                      snapshot.orchestratorId || "direct"
                    ]
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { style: { fontSize: 10.5, color: "var(--ostro-muted, #94a3b8)" }, children: [
                  snapshot.members.length,
                  " members"
                ] })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "button",
              {
                type: "button",
                onClick: onToggleRoster,
                "aria-label": "Team Members",
                title: "View team members & @mention",
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  height: 28,
                  padding: "0 9px",
                  borderRadius: 8,
                  border: rosterOpen ? "1px solid var(--ostro-accent, rgba(129, 140, 248, 0.65))" : "1px solid var(--ostro-border, #343644)",
                  backgroundColor: "var(--ostro-elevated, #262730)",
                  color: rosterOpen ? "var(--ostro-accent, #c7d2fe)" : "var(--ostro-text, #cbd5e1)",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer"
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamsGroupIcon, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: snapshot.members.length })
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                onClick: onClose,
                "aria-label": "Close Team Chat",
                title: "Close",
                style: {
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  border: "1px solid transparent",
                  backgroundColor: "transparent",
                  color: "var(--ostro-muted, #94a3b8)",
                  cursor: "pointer",
                  fontSize: 14,
                  lineHeight: 1
                },
                children: "\u2715"
              }
            )
          ] })
        ]
      }
    ),
    rosterOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "div",
      {
        style: {
          maxHeight: 175,
          overflowY: "auto",
          padding: "8px 12px",
          backgroundColor: "var(--ostro-bg, rgba(18, 19, 24, 0.72))",
          borderTop: "1px solid var(--ostro-border, #2b2d39)"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--ostro-muted, #94a3b8)", marginBottom: 6 }, children: "Session Team Roster (Click teammate to @mention)" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { display: "flex", flexDirection: "column", gap: 4 }, children: snapshot.members.map((m) => {
            const isTyping = typingIds.has(m.agentId);
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "button",
              {
                type: "button",
                disabled: m.kind === "user",
                onClick: () => m.kind === "agent" && onMentionMember(m),
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "5px 8px",
                  borderRadius: 8,
                  border: "1px solid var(--ostro-border, #2a2c37)",
                  backgroundColor: "var(--ostro-surface, #20222a)",
                  cursor: m.kind === "agent" ? "pointer" : "default",
                  textAlign: "left"
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8, minWidth: 0 }, children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                      "span",
                      {
                        style: {
                          position: "relative",
                          width: 24,
                          height: 24,
                          borderRadius: "50%",
                          backgroundColor: m.avatarColor,
                          color: "#ffffff",
                          fontSize: 10,
                          fontWeight: 700,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0
                        },
                        children: [
                          initialsOf(m.humanName),
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                            "span",
                            {
                              style: {
                                position: "absolute",
                                right: -1,
                                bottom: -1,
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                backgroundColor: isTyping ? "#f59e0b" : "#10b981",
                                border: "1.5px solid var(--ostro-surface, #1e1f24)"
                              }
                            }
                          )
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { minWidth: 0 }, children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { fontSize: 11.5, fontWeight: 600, color: "var(--ostro-text, #f1f5f9)" }, children: [
                        m.humanName,
                        m.kind === "user" ? " (You)" : ""
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { fontSize: 10, color: "var(--ostro-muted, #94a3b8)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, children: m.role || m.stageName || "Team Member" })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { fontSize: 10, fontWeight: 600, color: isTyping ? "#d97706" : "var(--ostro-accent, #818cf8)", flexShrink: 0 }, children: isTyping ? "typing..." : m.kind === "agent" ? `@${m.humanName}` : "online" })
                ]
              },
              `${m.agentId}-${m.stageId || ""}`
            );
          }) })
        ]
      }
    )
  ] });
};

// ../../Nodejs/OstroCoworkRegistries/plugins/team-chat-plugin/src/TeamMessageBubbleList.tsx
var import_react = __toESM(require("react"));
var import_jsx_runtime2 = require("react/jsx-runtime");
function renderHighlightedMentions(text) {
  const parts = String(text || "").split(/(@[A-Za-z][A-Za-z0-9_-]*)/g);
  return parts.map(
    (part, idx) => part.startsWith("@") ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "span",
      {
        style: {
          color: "var(--ostro-accent, #a5b4fc)",
          backgroundColor: "rgba(99, 102, 241, 0.14)",
          padding: "0 4px",
          borderRadius: 4,
          fontWeight: 600
        },
        children: part
      },
      idx
    ) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_react.default.Fragment, { children: part }, idx)
  );
}
var TeamMessageBubbleList = ({ messages, onRunCardAction }) => {
  const [expandedIds, setExpandedIds] = (0, import_react.useState)({});
  const endRef = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);
  const toggleDetails = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };
  if (messages.length === 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "div",
      {
        style: {
          height: 300,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          textAlign: "center",
          color: "var(--ostro-muted, #94a3b8)"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { fontSize: 12.5, fontWeight: 600, color: "var(--ostro-text, #e2e8f0)", marginBottom: 4 }, children: "Session Team Channel Ready" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { fontSize: 11, maxWidth: 320, lineHeight: 1.45 }, children: "Messages appear in chronological first-sent order as teammates coordinate, or send a message below to talk directly with any team member." })
        ]
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    "div",
    {
      style: {
        maxHeight: 350,
        minHeight: 240,
        overflowY: "auto",
        padding: "12px 14px",
        display: "flex",
        flexDirection: "column",
        gap: 10
      },
      children: [
        messages.map((msg) => {
          const isUser = msg.senderKind === "user";
          const hasDistinctLong = Boolean(msg.longObservation) && msg.longObservation.trim() !== msg.shortSummary.trim() && msg.longObservation.trim().length > msg.shortSummary.trim().length + 12;
          const isExpanded = Boolean(expandedIds[msg.id]);
          return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "div",
            {
              style: {
                display: "flex",
                flexDirection: isUser ? "row-reverse" : "row",
                alignItems: "flex-start",
                gap: 9
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                  "div",
                  {
                    style: {
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      backgroundColor: msg.senderColor || "#6366f1",
                      color: "#ffffff",
                      fontSize: 10.5,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      marginTop: 2
                    },
                    title: msg.senderRole ? `${msg.senderName} \xB7 ${msg.senderRole}` : msg.senderName,
                    children: initialsOf(msg.senderName)
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { maxWidth: "84%", minWidth: 0 }, children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                    "div",
                    {
                      style: {
                        display: "flex",
                        alignItems: "center",
                        justifyContent: isUser ? "flex-end" : "flex-start",
                        gap: 6,
                        marginBottom: 3,
                        flexWrap: "wrap"
                      },
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontSize: 11.5, fontWeight: 600, color: "var(--ostro-text, #f1f5f9)" }, children: msg.senderName }),
                        msg.senderRole && !isUser && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                          "span",
                          {
                            style: {
                              fontSize: 9.5,
                              color: "var(--ostro-muted, #94a3b8)",
                              backgroundColor: "var(--ostro-elevated, #272935)",
                              border: "1px solid var(--ostro-border, transparent)",
                              padding: "1px 5px",
                              borderRadius: 4
                            },
                            children: msg.senderRole
                          }
                        ),
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontSize: 9.5, color: "var(--ostro-muted, #64748b)" }, children: formatTime(msg.createdAt) })
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                    "div",
                    {
                      style: {
                        padding: "8px 11px",
                        borderRadius: isUser ? "12px 3px 12px 12px" : "3px 12px 12px 12px",
                        backgroundColor: isUser ? "var(--ostro-hover-bg, rgba(14, 165, 233, 0.18))" : "var(--ostro-elevated, #262833)",
                        border: isUser ? "1px solid var(--ostro-accent, rgba(56, 189, 248, 0.35))" : "1px solid var(--ostro-border, #323544)",
                        color: "var(--ostro-text, #e2e8f0)",
                        fontSize: 12,
                        lineHeight: 1.45,
                        wordBreak: "break-word"
                      },
                      children: [
                        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { children: renderHighlightedMentions(msg.shortSummary) }),
                        hasDistinctLong && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { marginTop: 6 }, children: [
                          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            "button",
                            {
                              type: "button",
                              onClick: () => toggleDetails(msg.id),
                              style: {
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                fontSize: 10.5,
                                fontWeight: 600,
                                color: "var(--ostro-accent, #7dd3fc)",
                                backgroundColor: "var(--ostro-surface, rgba(14, 165, 233, 0.1))",
                                border: "1px solid var(--ostro-border, rgba(56, 189, 248, 0.25))",
                                borderRadius: 6,
                                padding: "2px 7px",
                                cursor: "pointer"
                              },
                              children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: isExpanded ? "\u25BE Hide Detailed Observation" : "\u25B8 View Detailed Observation" })
                            }
                          ),
                          isExpanded && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                            "pre",
                            {
                              style: {
                                marginTop: 7,
                                padding: "8px 9px",
                                borderRadius: 8,
                                backgroundColor: "var(--ostro-code-bg, #16171d)",
                                border: "1px solid var(--ostro-border, #2c2f3d)",
                                color: "var(--ostro-code-text, #cbd5e1)",
                                fontSize: 10.5,
                                lineHeight: 1.45,
                                maxHeight: 220,
                                overflowY: "auto",
                                whiteSpace: "pre-wrap",
                                wordBreak: "break-word",
                                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
                              },
                              children: msg.longObservation
                            }
                          )
                        ] }),
                        Array.isArray(msg.cards) && msg.cards.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }, children: msg.cards.map((card) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                          "div",
                          {
                            style: {
                              padding: "8px 10px",
                              borderRadius: 8,
                              backgroundColor: "var(--ostro-surface, #1b1d25)",
                              border: "1px solid var(--ostro-border, #373a4b)"
                            },
                            children: [
                              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }, children: [
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontSize: 11, fontWeight: 700, color: "var(--ostro-text, #f8fafc)" }, children: card.title }),
                                card.badge && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { style: { fontSize: 9.5, fontWeight: 600, color: "var(--ostro-accent, #a5b4fc)", backgroundColor: "var(--ostro-elevated, rgba(99,102,241,0.18))", padding: "1px 6px", borderRadius: 999 }, children: card.badge })
                              ] }),
                              card.subtitle && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { fontSize: 10.5, color: "var(--ostro-muted, #94a3b8)", marginTop: 2 }, children: card.subtitle }),
                              card.fields && card.fields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginTop: 5 }, children: card.fields.map((f, i) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { style: { fontSize: 10, color: "var(--ostro-text, #cbd5e1)" }, children: [
                                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("strong", { style: { color: "var(--ostro-muted, #94a3b8)" }, children: [
                                  f.label,
                                  ":"
                                ] }),
                                " ",
                                f.value
                              ] }, i)) }),
                              card.actions && card.actions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 7 }, children: card.actions.map((act) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                                "button",
                                {
                                  type: "button",
                                  onClick: () => onRunCardAction(act),
                                  style: {
                                    fontSize: 10,
                                    fontWeight: 600,
                                    padding: "3px 8px",
                                    borderRadius: 6,
                                    border: "1px solid var(--ostro-accent, rgba(129,140,248,0.4))",
                                    backgroundColor: "var(--ostro-elevated, rgba(99,102,241,0.18))",
                                    color: "var(--ostro-text, #e0e7ff)",
                                    cursor: "pointer"
                                  },
                                  children: act.label
                                },
                                act.id
                              )) })
                            ]
                          },
                          card.id
                        )) })
                      ]
                    }
                  )
                ] })
              ]
            },
            msg.id
          );
        }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { ref: endRef })
      ]
    }
  );
};

// ../../Nodejs/OstroCoworkRegistries/plugins/team-chat-plugin/src/TeamTypingAndComposer.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
function formatTypingSentence(list) {
  if (list.length === 0) return "";
  if (list.length === 1) {
    const first = list[0];
    return first.role ? `${first.humanName} (${first.role}) is typing...` : `${first.humanName} is typing...`;
  }
  if (list.length === 2) {
    return `${list[0].humanName} and ${list[1].humanName} are typing...`;
  }
  return `${list[0].humanName}, ${list[1].humanName} and ${list.length - 2} more are typing...`;
}
var TeamTypingAndComposer = ({
  typingMembers,
  members,
  draft,
  setDraft,
  sending,
  onSend,
  inputRef
}) => {
  const agentMembers = members.filter((m) => m.kind === "agent");
  const autoLead = agentMembers.find((m) => /^team[-_]?lead/i.test(m.agentId) || /\bteam\s*lead\b|engineering.*lead/i.test(m.role)) || agentMembers.find((m) => /architect/i.test(m.role)) || agentMembers[0];
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { style: { borderTop: "1px solid var(--ostro-border, #313341)", backgroundColor: "var(--ostro-elevated, rgba(22, 23, 29, 0.9))" }, children: [
    typingMembers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "div",
      {
        "aria-live": "polite",
        style: {
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 14px",
          backgroundColor: "var(--ostro-hover-bg, rgba(99, 102, 241, 0.09))",
          borderBottom: "1px solid var(--ostro-border, rgba(99, 102, 241, 0.2))"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: { display: "flex", alignItems: "center" }, children: typingMembers.slice(0, 3).map((t, idx) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "span",
            {
              style: {
                width: 18,
                height: 18,
                marginLeft: idx === 0 ? 0 : -5,
                borderRadius: "50%",
                backgroundColor: t.avatarColor || "#6366f1",
                color: "#ffffff",
                fontSize: 8.5,
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1.5px solid var(--ostro-surface, #1e1f24)"
              },
              children: initialsOf(t.humanName)
            },
            t.key
          )) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 3 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { width: 5, height: 5, borderRadius: "50%", backgroundColor: "var(--ostro-accent, #a5b4fc)", opacity: 0.95 } }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { width: 5, height: 5, borderRadius: "50%", backgroundColor: "var(--ostro-accent, #818cf8)", opacity: 0.7 } }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { width: 5, height: 5, borderRadius: "50%", backgroundColor: "var(--ostro-accent, #6366f1)", opacity: 0.45 } })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { style: { fontSize: 11, fontWeight: 500, color: "var(--ostro-text, #c7d2fe)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }, children: formatTypingSentence(typingMembers) })
        ]
      }
    ),
    agentMembers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          gap: 5,
          padding: "6px 12px 2px 12px",
          overflowX: "auto"
        },
        children: agentMembers.slice(0, 6).map((m) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "button",
          {
            type: "button",
            onClick: () => {
              const token = `@${m.humanName} `;
              const next = draft.includes(`@${m.humanName}`) ? draft : `${token}${draft}`;
              setDraft(next);
              inputRef.current?.focus();
            },
            style: {
              fontSize: 10,
              fontWeight: 600,
              padding: "2px 7px",
              borderRadius: 999,
              border: "1px solid var(--ostro-border, #313444)",
              backgroundColor: "var(--ostro-surface, #232530)",
              color: "var(--ostro-text, #cbd5e1)",
              cursor: "pointer",
              whiteSpace: "nowrap"
            },
            title: m.role,
            children: [
              "@",
              m.humanName
            ]
          },
          m.agentId
        ))
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "form",
      {
        onSubmit: (e) => {
          e.preventDefault();
          onSend();
        },
        style: {
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 12px 10px 12px"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "input",
            {
              ref: inputRef,
              type: "text",
              value: draft,
              onChange: (e) => setDraft(e.target.value),
              placeholder: autoLead ? `Message ${autoLead.humanName} (Team Lead) automatically, or @teammate...` : "Message session team...",
              style: {
                flex: 1,
                height: 33,
                borderRadius: 9,
                border: "1px solid var(--ostro-border, #343746)",
                backgroundColor: "var(--ostro-input-bg, #232530)",
                color: "var(--ostro-text, #f8fafc)",
                padding: "0 11px",
                fontSize: 12,
                outline: "none"
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "submit",
              disabled: !draft.trim() || sending,
              "aria-label": "Send to Team Chat",
              title: "Send message",
              style: {
                width: 33,
                height: 33,
                borderRadius: 9,
                border: "none",
                backgroundColor: !draft.trim() || sending ? "var(--ostro-border, #2d2f3b)" : "var(--ostro-accent, #6366f1)",
                color: !draft.trim() || sending ? "var(--ostro-muted, #64748b)" : "var(--ostro-accent-text, #ffffff)",
                cursor: !draft.trim() || sending ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className: "h-3.5 w-3.5", children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("line", { x1: "22", y1: "2", x2: "11", y2: "13" }),
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("polygon", { points: "22 2 15 22 11 13 2 9 22 2" })
              ] })
            }
          )
        ]
      }
    )
  ] });
};

// ../../Nodejs/OstroCoworkRegistries/plugins/team-chat-plugin/ui.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var slot = "chat.topbar.pill";
var title = "Team Chat";
var order = 18;
var EMPTY_SNAPSHOT = {
  conversationId: "",
  orchestratorId: "direct",
  orchestratorName: "Direct",
  projectName: "",
  workspacePath: "",
  locked: false,
  members: [],
  messages: [],
  typingMembers: []
};
function TeamSessionGroupTrayPill() {
  const [urlMeta, setUrlMeta] = (0, import_react2.useState)(() => readTeamUrlMeta());
  const [snapshot, setSnapshot] = (0, import_react2.useState)(EMPTY_SNAPSHOT);
  const [draft, setDraft] = (0, import_react2.useState)("");
  const [sending, setSending] = (0, import_react2.useState)(false);
  const wrapRef = (0, import_react2.useRef)(null);
  const inputRef = (0, import_react2.useRef)(null);
  const open = urlMeta.teamChatMode === "open" || urlMeta.teamChatMode === "roster";
  const rosterOpen = urlMeta.teamChatMode === "roster";
  const setOpenMode = (0, import_react2.useCallback)((mode) => {
    updateHashParams({ teamChat: mode });
    setUrlMeta(readTeamUrlMeta());
  }, []);
  const refreshGroup = (0, import_react2.useCallback)(async () => {
    const api = getBridgeApi();
    const meta = readTeamUrlMeta();
    if (!api?.executePluginCommand) return;
    const cmd = meta.taskId ? "team-chat.ensureSession" : "team-chat.getSessionGroup";
    const res = await api.executePluginCommand(cmd, {
      conversationId: meta.taskId,
      orchestratorId: meta.orchestratorId,
      projectName: meta.projectName,
      workspacePath: meta.workspacePath,
      lock: Boolean(meta.taskId)
    }).catch(() => null);
    if (res && typeof res === "object" && Array.isArray(res.members)) {
      setSnapshot(res);
    }
  }, []);
  (0, import_react2.useEffect)(() => {
    const sync = () => {
      const next = readTeamUrlMeta();
      setUrlMeta(
        (prev) => prev.taskId === next.taskId && prev.orchestratorId === next.orchestratorId && prev.projectName === next.projectName && prev.teamChatMode === next.teamChatMode ? prev : next
      );
    };
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    const timer = window.setInterval(sync, 700);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
      window.clearInterval(timer);
    };
  }, []);
  (0, import_react2.useEffect)(() => {
    void refreshGroup();
  }, [urlMeta.taskId, urlMeta.orchestratorId, urlMeta.projectName, refreshGroup]);
  (0, import_react2.useEffect)(() => {
    const api = getBridgeApi();
    if (!api?.onEvent) return void 0;
    return api.onEvent((ev) => {
      if (ev.topic === "team.chat.updated" && ev.payload && typeof ev.payload === "object") {
        const incoming = ev.payload;
        const currentTask = readTeamUrlMeta().taskId;
        if (incoming.conversationId && incoming.conversationId === currentTask) {
          setSnapshot(incoming);
        }
      }
    });
  }, []);
  (0, import_react2.useEffect)(() => {
    if (!open) return void 0;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpenMode("");
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpenMode("");
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open, setOpenMode]);
  const handleSend = async () => {
    const text = draft.trim();
    const api = getBridgeApi();
    if (!text || !api?.executePluginCommand) return;
    setSending(true);
    setDraft("");
    try {
      const meta = readTeamUrlMeta();
      let convId = meta.taskId;
      if (!convId) {
        convId = `chat-${Date.now()}`;
        const now = Date.now();
        const esc = (s) => String(s || "").replace(/'/g, "''");
        await api.dbQuery?.(
          `INSERT INTO conversation (id, project_name, workspace_path, orchestrator_id, title, provider, model, effort, status, created_at, updated_at)
           VALUES ('${esc(convId)}', '${esc(meta.projectName || "No Project")}', '${esc(meta.workspacePath)}', '${esc(meta.orchestratorId)}', '${esc(text.slice(0, 60))}', '${esc(meta.provider)}', '${esc(meta.model)}', 'Medium', 'active', ${now}, ${now})
           ON CONFLICT(id) DO NOTHING;`
        );
        updateHashParams({ taskId: convId, orchestrator: meta.orchestratorId });
        setUrlMeta(readTeamUrlMeta());
      }
      const res = await api.executePluginCommand("team-chat.sendUserMessage", {
        conversationId: convId,
        text,
        orchestratorId: meta.orchestratorId,
        projectName: meta.projectName,
        workspacePath: meta.workspacePath,
        provider: meta.provider,
        model: meta.model
      });
      if (res?.snapshot) setSnapshot(res.snapshot);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };
  const handleMentionMember = (member) => {
    const token = `@${member.humanName} `;
    setDraft((cur) => cur.includes(`@${member.humanName}`) ? cur : `${token}${cur}`);
    setOpenMode("open");
    setTimeout(() => inputRef.current?.focus(), 20);
  };
  const handleRunCardAction = (action) => {
    if (!action.command) return;
    void getBridgeApi()?.executePluginCommand?.(action.command, action.args || {});
  };
  const anyoneTyping = snapshot.typingMembers.length > 0;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { ref: wrapRef, className: "relative", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        type: "button",
        onClick: () => setOpenMode(open ? "" : "open"),
        "aria-label": "Session Team Group Chat",
        title: anyoneTyping ? `Session Team Chat \u2014 ${snapshot.typingMembers.map((t) => t.humanName).join(", ")} typing...` : "Session Team Group Chat",
        className: `relative flex h-7 w-7 items-center justify-center rounded-lg border transition ${open ? "border-indigo-400/70 bg-indigo-500/20 text-indigo-200" : "border-[#2c2d37] bg-[#21222a] text-slate-300 hover:border-indigo-400/50 hover:text-white"}`,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(TeamsGroupIcon, { className: "h-4 w-4 text-indigo-400" }),
          anyoneTyping && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "span",
            {
              style: {
                position: "absolute",
                right: 3,
                top: 3,
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: "#f59e0b",
                boxShadow: "0 0 6px #f59e0b"
              }
            }
          )
        ]
      }
    ),
    open && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "div",
      {
        style: {
          width: 440,
          backgroundColor: "var(--ostro-surface, #1e1f26)",
          borderColor: "var(--ostro-border, #343644)",
          color: "var(--ostro-text, #e2e8f0)",
          overflow: "hidden"
        },
        className: "absolute right-0 top-9 z-50 rounded-2xl border text-xs shadow-2xl",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            TeamChatHeaderAndRoster,
            {
              snapshot,
              rosterOpen,
              onToggleRoster: () => setOpenMode(rosterOpen ? "open" : "roster"),
              onMentionMember: handleMentionMember,
              onClose: () => setOpenMode("")
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(TeamMessageBubbleList, { messages: snapshot.messages, onRunCardAction: handleRunCardAction }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            TeamTypingAndComposer,
            {
              typingMembers: snapshot.typingMembers,
              members: snapshot.members,
              draft,
              setDraft,
              sending,
              onSend: () => void handleSend(),
              inputRef
            }
          )
        ]
      }
    )
  ] });
}
