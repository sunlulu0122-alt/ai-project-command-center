import { useCallback, useMemo, useState } from "react";
import { Background, Controls, Handle, Position, ReactFlow, useEdgesState, useNodesState } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowBendUpLeft, ArrowsOut, Bell, Brain, CaretDown, ChartLineUp, Check, CheckCircle,
  FileCode, FolderSimple, GitBranch, Graph, Hash, LockKey, MagnifyingGlass,
  PaperPlaneTilt, Paperclip, Plus, ShieldCheck, SlidersHorizontal, Sparkle,
  UsersThree, WarningCircle, X, Clock,
} from "@phosphor-icons/react";
import { avatars, baseEdges, baseNodes, initialMessages, projects, rooms } from "./data.js";

const toneLabel = { done: "已完成", running: "运行中", blocked: "阻断", waiting: "等待中", reworking: "返工中" };

function AgentAvatar({ src, size = "md", alt = "智能体头像" }) {
  const logoPath = { deepseek: "/model-logos/deepseek.svg", gpt: "/model-logos/openai.svg", codex: "/model-logos/codex.svg" }[src] ?? "/model-logos/openai.svg";
  return <span className={`agent-avatar model-logo logo-${src} avatar-${size}`}><img src={logoPath} alt={alt} /></span>;
}

function TaskNode({ data, selected }) {
  return (
    <div className={`task-node tone-${data.tone} ${selected ? "is-selected" : ""}`}>
      <Handle type="target" position={Position.Top} />
      <div className="task-node-head">
        {data.avatar ? <AgentAvatar src={data.avatar} size="xs" alt={`${data.actor}头像`} /> : <span className="node-glyph"><Hash size={14} weight="bold" /></span>}
        <span className="task-node-title">{data.label}</span>
      </div>
      <div className="task-node-actor">{data.actor}</div>
      <div className="task-node-meta">
        <span className={`node-status status-${data.tone}`}>{toneLabel[data.tone] ?? data.status}</span>
        {(data.cost || data.context) && <span>{[data.cost, data.context].filter(Boolean).join(" · ")}</span>}
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

const nodeTypes = { task: TaskNode };

function ModeSwitch({ mode, setMode }) {
  return (
    <div className="mode-switch" aria-label="使用模式">
      <button className={mode === "novice" ? "active" : ""} onClick={() => setMode("novice")}><Sparkle size={15} weight="fill" />小白模式</button>
      <button className={mode === "expert" ? "active" : ""} onClick={() => setMode("expert")}><SlidersHorizontal size={15} />专业模式</button>
    </div>
  );
}

function Sidebar({ projectId, setProjectId, roomId, setRoomId }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand"><span className="brand-mark"><UsersThree size={20} weight="fill" /></span><span>AI 项目指挥群</span></div>
      <div className="sidebar-search"><MagnifyingGlass size={16} /><input aria-label="搜索项目或对话" placeholder="搜索项目或对话" /><button aria-label="新建项目"><Plus size={17} /></button></div>
      <div className="sidebar-section-title"><span>项目与群组</span><Plus size={15} /></div>
      <div className="project-list">
        {projects.map((project) => (
          <button key={project.id} className={`project-row ${projectId === project.id ? "active" : ""}`} onClick={() => setProjectId(project.id)}>
            <span className={`project-icon project-${project.tone}`}><FolderSimple size={16} weight="fill" /></span>
            <span className="project-copy"><strong>{project.name}</strong><small><i className={`presence ${project.tone}`} />{project.status}</small></span>
          </button>
        ))}
      </div>
      <div className="sidebar-section-title room-heading"><span>达芬奇商净</span><CaretDown size={14} /></div>
      <nav className="room-list" aria-label="项目群组">
        {rooms.map((room) => <button key={room.id} className={roomId === room.id ? "active" : ""} onClick={() => setRoomId(room.id)}>{room.name}</button>)}
      </nav>
      <div className="sidebar-spacer" />
      <nav className="utility-list">
        <button><Brain size={17} />模型与成本</button><button><ShieldCheck size={17} />安全与权限</button><button><FileCode size={17} />知识与记忆</button>
      </nav>
      <div className="profile-row"><AgentAvatar src={avatars.reviewer} size="sm" alt="项目负责人头像" /><span><strong>独立开发者</strong><small>项目负责人</small></span><CaretDown size={14} /></div>
    </aside>
  );
}

function ChatMessage({ message, expert }) {
  return (
    <article className={`chat-message message-${message.type}`}>
      <AgentAvatar src={message.avatar} alt={`${message.actor}头像`} />
      <div className="message-content">
        <div className="message-heading"><strong>{message.actor}</strong><span className="role-chip">{message.role}</span><time>{message.time}</time></div>
        <h3>{message.title}</h3><p>{message.body}</p>
        {message.artifact && (
          <div className="artifact-row"><span className="artifact-icon"><GitBranch size={18} weight="bold" /></span><span><strong>{message.artifact.branch}</strong><small>{expert ? `提交 ${message.artifact.commit}` : "代码变更已保存"}</small></span><span className="diff-stat"><b>+{message.artifact.additions.toLocaleString()}</b><i>-{message.artifact.deletions}</i></span></div>
        )}
        {message.findings && (
          <div className="finding-list">{message.findings.map((finding, index) => <div className="finding" key={finding.title}><span>{index + 1}.</span><span><strong>【阻断】{finding.title}</strong><small>{finding.text}</small></span><em className={finding.level === "高危" ? "danger" : "warning"}>{finding.level}</em></div>)}</div>
        )}
        {message.checklist && <ul className="message-checklist">{message.checklist.map((item) => <li key={item}><CheckCircle size={15} weight="fill" />{item}</li>)}</ul>}
        <div className={`message-state state-${message.type}`}>
          {message.type === "success" && <CheckCircle size={15} weight="fill" />}{message.type === "blocked" && <ArrowBendUpLeft size={15} />}{(message.type === "working" || message.type === "waiting") && <Clock size={15} />}
          <span>{message.type === "success" ? "任务完成" : message.type === "blocked" ? "已返回开发修改" : message.type === "working" ? "开发中" : "等待审查通过"}</span>
        </div>
      </div>
    </article>
  );
}

function ChatPanel({ mode, messages, setMessages }) {
  const [draft, setDraft] = useState("");
  const publish = () => {
    const text = draft.trim(); if (!text) return;
    setMessages((current) => [...current, { id: `user-${Date.now()}`, actor: "项目负责人", role: "老板", avatar: avatars.reviewer, time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }), title: "新任务已发布", body: text, type: "success" }]);
    setDraft("");
  };
  return (
    <section className="chat-panel">
      {mode === "novice" && <div className="novice-guide"><Sparkle size={18} weight="fill" /><span><strong>你只需描述目标</strong><small>系统会自动安排开发、审查和测试；涉及发布或高风险操作时再询问你。</small></span><button>了解流程</button></div>}
      <div className="chat-scroll">{messages.map((message) => <ChatMessage key={message.id} message={message} expert={mode === "expert"} />)}</div>
      <div className="composer"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); publish(); } }} placeholder={mode === "novice" ? "说出你想完成什么，例如：修复登录问题并发布测试版" : "输入任务或消息，支持 @ 成员或智能体"} /><div className="composer-actions"><span><button aria-label="添加附件"><Paperclip size={17} /></button><button><UsersThree size={17} />智能体/成员</button></span><button className="primary-button" onClick={publish}>发布任务 <PaperPlaneTilt size={17} weight="fill" /></button></div></div>
    </section>
  );
}

function NodeInspector({ node, mode, onClose, onReturn }) {
  if (!node) return <aside className="node-inspector empty-inspector"><Graph size={28} /><strong>选择一个任务节点</strong><span>查看负责人、状态、证据和下一步操作。</span></aside>;
  const expert = mode === "expert";
  const needsRework = node.id === "backend" && ["blocked", "reworking"].includes(node.data.tone);
  const nodeCopy = needsRework
    ? {
        summary: "删除接口未校验资源拥有者与操作者关系，可能造成越权删除。",
        scope: expert ? "src/services/ResourceService.java:128" : "后端资源权限校验",
        gates: ["补充资源归属校验", "新增越权回归测试", "记录审计日志"],
      }
    : {
        summary: node.data.tone === "done" ? "该节点已通过当前质量门禁，证据已归档。" : "该节点正按依赖关系等待或执行，暂无需要你处理的阻断。",
        scope: expert ? `任务节点：${node.id}` : "系统正在自动推进",
        gates: node.data.tone === "done" ? ["产物已保存", "验收条件已核对"] : ["等待上游依赖", "完成后自动进入下一道门禁"],
      };
  return (
    <aside className="node-inspector">
      <div className="inspector-head"><span><small>选中节点</small><strong>{node.data.label}</strong></span><button onClick={onClose} aria-label="关闭节点详情"><X size={17} /></button></div>
      <div className={`inspector-status inspector-${node.data.tone}`}><WarningCircle size={18} weight="fill" />{node.data.status}</div>
      <dl><div><dt>负责人</dt><dd>{node.data.actor}</dd></div>{expert && <div><dt>模型路由</dt><dd>{node.data.actor}</dd></div>}{expert && <div><dt>演示消耗</dt><dd>{node.data.cost ?? "—"}</dd></div>}<div><dt>当前状态</dt><dd>{toneLabel[node.data.tone] ?? node.data.status}</dd></div></dl>
      <div className="inspector-section"><h4>{needsRework ? "问题描述" : "节点摘要"}</h4><p>{nodeCopy.summary}</p></div>
      <div className="inspector-section"><h4>{expert ? "证据与范围" : "你需要知道的"}</h4><code>{nodeCopy.scope}</code></div>
      <div className="inspector-section"><h4>质量门禁</h4><ul>{nodeCopy.gates.map((gate) => <li key={gate}><Check size={14} />{gate}</li>)}</ul></div>
      {needsRework && <button className="danger-action" onClick={onReturn}><ArrowBendUpLeft size={17} />返回 DeepSeek 修改</button>}<button className="secondary-action"><UsersThree size={17} />重新指派</button>
    </aside>
  );
}

function WorkflowPanel({ mode, expanded, nodes, edges, setNodes, setMessages }) {
  const [selectedId, setSelectedId] = useState("backend");
  const selectedNode = nodes.find((node) => node.id === selectedId);
  const onReturn = useCallback(() => {
    setNodes((current) => current.map((node) => node.id === "backend" ? { ...node, data: { ...node.data, status: "返工中", tone: "reworking" } } : node));
    setMessages((current) => [...current, { id: `return-${Date.now()}`, actor: "项目总监", role: "自动调度", avatar: avatars.codex, time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }), title: "后端权限接口已返回修改", body: "DeepSeek V4 Pro 已收到阻断问题、文件范围和验收条件。", type: "working" }]);
  }, [setMessages, setNodes]);
  return (
    <section className={`workflow-panel ${expanded ? "expanded" : ""}`}>
      <div className="workflow-canvas"><ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodeClick={(_, node) => setSelectedId(node.id)} fitView minZoom={0.55} maxZoom={1.45} proOptions={{ hideAttribution: true }}><Background color="#dce5df" gap={24} size={1} /><Controls showInteractive={false} /></ReactFlow></div>
      <NodeInspector node={selectedNode} mode={mode} onClose={() => setSelectedId(null)} onReturn={onReturn} />
    </section>
  );
}

export function App() {
  const [mode, setModeState] = useState(() => window.localStorage.getItem("ai-command-center-mode") === "expert" ? "expert" : "novice"), [view, setView] = useState("chat"), [projectId, setProjectId] = useState("davinci"), [roomId, setRoomId] = useState("general"), [messages, setMessages] = useState(initialMessages);
  const setMode = useCallback((nextMode) => { window.localStorage.setItem("ai-command-center-mode", nextMode); setModeState(nextMode); }, []);
  const [nodes, setNodes] = useNodesState(baseNodes); const [edges] = useEdgesState(baseEdges);
  const selectedProject = useMemo(() => projects.find((project) => project.id === projectId) ?? projects[0], [projectId]);
  const selectedRoom = useMemo(() => rooms.find((room) => room.id === roomId) ?? rooms[0], [roomId]);
  return (
    <main className={`app-shell mode-${mode} view-${view}`}>
      <Sidebar projectId={projectId} setProjectId={setProjectId} roomId={roomId} setRoomId={setRoomId} />
      <section className="main-workspace">
        <header className="topbar">
          <div className="project-title"><span className="project-badge"><LockKey size={19} weight="fill" /></span><span><strong>{selectedRoom.name}</strong><small>{selectedProject.name} · 6 个智能体 · 本地优先</small></span></div>
          <div className="view-switch" aria-label="主视图"><button className={view === "chat" ? "active" : ""} onClick={() => setView("chat")}><UsersThree size={17} />群聊</button><button className={view === "workflow" ? "active" : ""} onClick={() => setView("workflow")}><Graph size={17} />任务图</button></div>
          <ModeSwitch mode={mode} setMode={setMode} />
          <div className="topbar-actions"><button aria-label="搜索"><MagnifyingGlass size={19} /></button><button aria-label="通知" className="notification-button"><Bell size={19} /><i /></button><AgentAvatar src={avatars.reviewer} size="sm" alt="用户头像" /></div>
        </header>
        <div className="context-strip"><span className="live-dot" /><strong>权限系统 · 任务图</strong><span className="prototype-badge">原型演示数据</span><span>当前阶段：独立审查返工</span><span className="strip-spacer" />{mode === "expert" ? <><span><ChartLineUp size={15} />演示预算 ¥18.72 / ¥50</span><span><Brain size={15} />上下文仪表：等待真实数据接入</span></> : <span><ShieldCheck size={15} />预算、上下文与权限由系统托管</span>}{view === "chat" && <button onClick={() => setView("workflow")}><ArrowsOut size={15} />全屏任务图</button>}</div>
        <div className="workspace-body">{view === "chat" && <ChatPanel mode={mode} messages={messages} setMessages={setMessages} />}<WorkflowPanel mode={mode} expanded={view === "workflow"} nodes={nodes} edges={edges} setNodes={setNodes} setMessages={setMessages} /></div>
      </section>
    </main>
  );
}
