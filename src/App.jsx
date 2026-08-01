import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Background, Controls, Handle, Position, ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowBendUpLeft, ArrowsOut, Bell, Brain, CaretDown, ChartLineUp, Check, CheckCircle,
  Clock, FileCode, FileText, FolderSimple, GitBranch, Graph, Hash, Info, LockKey,
  MagnifyingGlass, PaperPlaneTilt, Paperclip, Plus, ShieldCheck, SlidersHorizontal,
  Sparkle, UsersThree, WarningCircle, X,
} from "@phosphor-icons/react";
import { avatars } from "./data.js";
import { loadCompanionStatus } from "./companion-client.js";
import {
  addAttachmentReference,
  createLocalProject,
  createMemorySnapshot,
  loadWorkspace,
  markNotificationsRead,
  modelPresentation,
  publishLocalTask,
  reassignLocalTask,
  recordRework,
  saveWorkspace,
  updateWorkspaceSettings,
} from "./local-workspace.js";

const toneLabel = { done: "已完成", running: "运行中", blocked: "阻断", waiting: "等待中", reworking: "返工中" };

function AgentAvatar({ src, size = "md", alt = "智能体头像" }) {
  const logoPath = { deepseek: "/model-logos/deepseek.svg", gpt: "/model-logos/openai.svg", codex: "/model-logos/codex.svg" }[src] ?? "/model-logos/openai.svg";
  return <span className={`agent-avatar model-logo logo-${src} avatar-${size}`}><img src={logoPath} alt={alt} /></span>;
}

function ModalShell({ title, subtitle, onClose, children, wide = false }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className={`modal-card ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <header className="modal-head"><span><strong>{title}</strong>{subtitle && <small>{subtitle}</small>}</span><button onClick={onClose} aria-label="关闭"><X size={18} /></button></header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );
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
      <div className="task-node-meta"><span className={`node-status status-${data.tone}`}>{toneLabel[data.tone] ?? data.status}</span>{(data.cost || data.context) && <span>{[data.cost, data.context].filter(Boolean).join(" · ")}</span>}</div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

const nodeTypes = { task: TaskNode };

function ModeSwitch({ mode, setMode }) {
  return <div className="mode-switch" aria-label="使用模式"><button className={mode === "novice" ? "active" : ""} onClick={() => setMode("novice")}><Sparkle size={15} weight="fill" />小白模式</button><button className={mode === "expert" ? "active" : ""} onClick={() => setMode("expert")}><SlidersHorizontal size={15} />专业模式</button></div>;
}

function Sidebar({ projects, rooms, activeProjectId, activeRoomId, query, setQuery, searchRef, onProject, onRoom, onNewProject, utility, setUtility }) {
  const filteredProjects = projects.filter((project) => project.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <aside className="sidebar">
      <div className="sidebar-brand"><span className="brand-mark"><UsersThree size={20} weight="fill" /></span><span>AI 项目指挥群</span></div>
      <div className="sidebar-search"><MagnifyingGlass size={16} /><input ref={searchRef} aria-label="搜索项目或对话" placeholder="搜索项目或对话" value={query} onChange={(event) => setQuery(event.target.value)} /><button aria-label="新建项目" onClick={onNewProject}><Plus size={17} /></button></div>
      <div className="sidebar-section-title"><span>项目与群组</span><button aria-label="新建项目" onClick={onNewProject}><Plus size={15} /></button></div>
      <div className="project-list">
        {filteredProjects.map((project) => <button key={project.id} className={`project-row ${activeProjectId === project.id ? "active" : ""}`} onClick={() => onProject(project.id)}><span className={`project-icon project-${project.tone}`}><FolderSimple size={16} weight="fill" /></span><span className="project-copy"><strong>{project.name}</strong><small><i className={`presence ${project.tone}`} />{project.status}</small></span></button>)}
        {!filteredProjects.length && <div className="sidebar-empty">没有匹配项目</div>}
      </div>
      <div className="sidebar-section-title room-heading"><span>当前项目群组</span><CaretDown size={14} /></div>
      <nav className="room-list" aria-label="项目群组">{rooms.map((room) => <button key={room.id} className={activeRoomId === room.id ? "active" : ""} onClick={() => onRoom(room.id)}>{room.name}</button>)}</nav>
      <div className="sidebar-spacer" />
      <nav className="utility-list"><button className={utility === "models" ? "active" : ""} onClick={() => setUtility("models")}><Brain size={17} />模型与成本</button><button className={utility === "security" ? "active" : ""} onClick={() => setUtility("security")}><ShieldCheck size={17} />安全与权限</button><button className={utility === "memory" ? "active" : ""} onClick={() => setUtility("memory")}><FileCode size={17} />知识与记忆</button></nav>
      <div className="profile-row"><AgentAvatar src={avatars.reviewer} size="sm" alt="项目负责人头像" /><span><strong>独立开发者</strong><small>项目负责人</small></span><CaretDown size={14} /></div>
    </aside>
  );
}

function ChatMessage({ message, expert }) {
  const stateLabel = message.stateLabel ?? (message.type === "success" ? "任务完成" : message.type === "blocked" ? "已返回开发修改" : message.type === "working" ? "开发中" : "等待后续条件");
  return (
    <article className={`chat-message message-${message.type}`}>
      <AgentAvatar src={message.avatar} alt={`${message.actor}头像`} />
      <div className="message-content">
        <div className="message-heading"><strong>{message.actor}</strong><span className="role-chip">{message.role}</span><time>{message.time}</time></div>
        <h3>{message.title}</h3><p>{message.body}</p>
        {message.artifact && <div className="artifact-row"><span className="artifact-icon"><GitBranch size={18} weight="bold" /></span><span><strong>{message.artifact.branch}</strong><small>{expert ? `提交 ${message.artifact.commit}` : "代码变更已保存"}</small></span><span className="diff-stat"><b>+{message.artifact.additions.toLocaleString()}</b><i>-{message.artifact.deletions}</i></span></div>}
        {message.findings && <div className="finding-list">{message.findings.map((finding, index) => <div className="finding" key={finding.title}><span>{index + 1}.</span><span><strong>【阻断】{finding.title}</strong><small>{finding.text}</small></span><em className={finding.level === "高危" ? "danger" : "warning"}>{finding.level}</em></div>)}</div>}
        {message.checklist && <ul className="message-checklist">{message.checklist.map((item) => <li key={item}><CheckCircle size={15} weight="fill" />{item}</li>)}</ul>}
        <div className={`message-state state-${message.type}`}>{message.type === "success" && <CheckCircle size={15} weight="fill" />}{message.type === "blocked" && <ArrowBendUpLeft size={15} />}{(message.type === "working" || message.type === "waiting") && <Clock size={15} />}<span>{stateLabel}</span></div>
      </div>
    </article>
  );
}

function ChatPanel({ mode, messages, onPublish, onAttachment, onMembers, onExplain }) {
  const [draft, setDraft] = useState("");
  const publish = () => { const text = draft.trim(); if (!text) return; onPublish(text); setDraft(""); };
  return (
    <section className="chat-panel">
      {mode === "novice" && <div className="novice-guide"><Sparkle size={18} weight="fill" /><span><strong>你只需描述目标</strong><small>系统先在本地分解和排队；接通模型前不会真正调用任何模型。</small></span><button onClick={onExplain}>了解流程</button></div>}
      <div className="chat-scroll">{messages.length ? messages.map((message) => <ChatMessage key={message.id} message={message} expert={mode === "expert"} />) : <div className="empty-room"><UsersThree size={28} /><strong>这个群组还没有消息</strong><span>在下方发布任务，系统会将本地规划记录在这里。</span></div>}</div>
      <div className="composer"><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); publish(); } }} placeholder={mode === "novice" ? "说出你想完成什么，例如：修复登录问题并发布测试版" : "输入任务或消息，支持本地路由与证据记录"} /><div className="composer-actions"><span><button aria-label="添加附件" onClick={onAttachment}><Paperclip size={17} /></button><button onClick={onMembers}><UsersThree size={17} />智能体/成员</button></span><button className="primary-button" onClick={publish}>本地规划 <PaperPlaneTilt size={17} weight="fill" /></button></div></div>
    </section>
  );
}

function NodeInspector({ node, mode, onClose, onReturn, onReassign }) {
  if (!node) return <aside className="node-inspector empty-inspector"><Graph size={28} /><strong>选择一个任务节点</strong><span>查看负责人、状态、证据和下一步操作。</span></aside>;
  const expert = mode === "expert";
  const needsRework = ["blocked", "reworking"].includes(node.data.tone);
  const summary = node.data.summary ?? (needsRework ? "该节点存在阻断问题，需要返工后重新进入审查。" : "节点按本地任务图等待或执行。");
  const scope = node.data.scope ?? (expert ? `任务节点：${node.id}` : "系统正在本地推进");
  const gates = node.data.gates ?? (needsRework ? ["修复阻断问题", "补充验证证据"] : ["等待上游依赖", "完成后进入质量门禁"]);
  const StatusIcon = needsRework ? WarningCircle : CheckCircle;
  return (
    <aside className="node-inspector">
      <div className="inspector-head"><span><small>选中节点</small><strong>{node.data.label}</strong></span><button onClick={onClose} aria-label="关闭节点详情"><X size={17} /></button></div>
      <div className={`inspector-status inspector-${node.data.tone}`}><StatusIcon size={18} weight="fill" />{node.data.status}</div>
      <dl><div><dt>负责人</dt><dd>{node.data.actor}</dd></div>{expert && <div><dt>本地路由</dt><dd>{node.data.actor}</dd></div>}<div><dt>当前状态</dt><dd>{toneLabel[node.data.tone] ?? node.data.status}</dd></div></dl>
      <div className="inspector-section"><h4>{needsRework ? "问题描述" : "节点摘要"}</h4><p>{summary}</p></div>
      <div className="inspector-section"><h4>{expert ? "证据与范围" : "你需要知道的"}</h4><code>{scope}</code></div>
      <div className="inspector-section"><h4>质量门禁</h4><ul>{gates.map((gate) => <li key={gate}><Check size={14} />{gate}</li>)}</ul></div>
      {needsRework && <button className="danger-action" onClick={onReturn}><ArrowBendUpLeft size={17} />记录返工请求</button>}<button className="secondary-action" onClick={onReassign}><UsersThree size={17} />重新指派</button>
    </aside>
  );
}

function WorkflowPanel({ project, mode, expanded, onReturn, onReassign }) {
  const [selectedId, setSelectedId] = useState(project.nodes.some((node) => node.id === "backend") ? "backend" : project.nodes[0]?.id);
  useEffect(() => { setSelectedId(project.nodes.some((node) => node.id === "backend") ? "backend" : project.nodes[0]?.id); }, [project.id]);
  const selectedNode = project.nodes.find((node) => node.id === selectedId);
  return <section className={`workflow-panel ${expanded ? "expanded" : ""}`}><div className="workflow-canvas"><ReactFlow nodes={project.nodes} edges={project.edges} nodeTypes={nodeTypes} onNodeClick={(_, node) => setSelectedId(node.id)} fitView minZoom={0.45} maxZoom={1.45} proOptions={{ hideAttribution: true }}><Background color="#dce5df" gap={24} size={1} /><Controls showInteractive={false} /></ReactFlow></div><NodeInspector node={selectedNode} mode={mode} onClose={() => setSelectedId(null)} onReturn={() => onReturn(selectedNode)} onReassign={() => onReassign(selectedNode)} /></section>;
}

function NewProjectModal({ onClose, onCreate }) {
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [error, setError] = useState("");
  const submit = (event) => { event.preventDefault(); try { onCreate({ name, goal }); } catch (caught) { setError(caught.message); } };
  return <ModalShell title="新建项目" subtitle="只建立本地工作区，不调用任何模型" onClose={onClose}><form className="stack-form" onSubmit={submit}><label>项目名称<input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="例如：新产品官网" /></label><label>项目目标<textarea value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="说明要交付什么，以及怎样算完成" /></label>{error && <p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-action" onClick={onClose}>取消</button><button type="submit" className="primary-button">创建本地项目</button></div></form></ModalShell>;
}

function MembersModal({ onClose }) {
  return <ModalShell title="智能体与成员" subtitle="当前均为本地角色配置，尚未连接模型" onClose={onClose} wide><div className="agent-grid">{Object.entries(modelPresentation).map(([id, item]) => <article key={id} className="agent-card"><AgentAvatar src={item.avatar} /><span><strong>{item.actor}</strong><small>{id}</small></span><em>待连接</em></article>)}</div><div className="notice-box"><Info size={18} /><span>接通适配器前，这些角色只参与本地任务分工，不会发送请求或消耗 API 额度。</span></div></ModalShell>;
}

function ReassignModal({ node, onClose, onAssign }) {
  return <ModalShell title={`重新指派：${node.data.label}`} subtitle="只更新本地任务计划" onClose={onClose}><div className="selection-list">{Object.entries(modelPresentation).map(([id, item]) => <button key={id} onClick={() => onAssign(id)}><AgentAvatar src={item.avatar} size="sm" /><span><strong>{item.actor}</strong><small>模型接通后再执行</small></span><CheckCircle size={18} /></button>)}</div></ModalShell>;
}

function FlowModal({ onClose }) {
  const steps = ["你发布目标", "系统本地拆分任务并选择角色", "模型接通后执行开发", "独立审查发现问题并返工", "Codex 在你授权后测试、Git 与发布", "重要结论写入本地记忆摘要"];
  return <ModalShell title="项目工作流程" subtitle="小白模式只需要关注目标、风险和确认" onClose={onClose}><ol className="flow-steps">{steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol></ModalShell>;
}

function Notifications({ items, onClose, onRead }) {
  return <aside className="notification-popover"><header><strong>通知</strong><span><button onClick={onRead}>全部已读</button><button onClick={onClose} aria-label="关闭通知"><X size={16} /></button></span></header><div>{items.length ? items.map((item) => <article key={item.id} className={item.read ? "read" : ""}><i /><span><strong>{item.title}</strong><small>{item.body}</small></span><time>{item.at}</time></article>) : <p className="empty-copy">暂无通知</p>}</div></aside>;
}

function UtilityDrawer({ type, workspace, project, companion, onClose, onSettings, onMemory, onRefresh }) {
  const latestMemory = project.memoryEntries[0];
  const providerState = (id) => {
    if (id.startsWith("deepseek")) return companion.providers.find((item) => item.id === "deepseek")?.status ?? "unavailable";
    return "native-only";
  };
  const providerLabel = { ready: "已配置", "missing-config": "待配置", "native-only": "原生执行", unavailable: "未连接" };
  return (
    <aside className="utility-drawer">
      <header><span><small>本地控制台</small><strong>{type === "models" ? "模型与成本" : type === "security" ? "安全与权限" : "知识与记忆"}</strong></span><button onClick={onClose} aria-label="关闭面板"><X size={18} /></button></header>
      {type === "models" && <div className="drawer-content"><div className={`notice-box ${companion.status === "ok" ? "safe" : ""}`}><Info size={18} /><span>{companion.status === "ok" ? `本地伴侣服务 ${companion.version ? `v${companion.version} ` : ""}已连接。实际模型调用仍需明确批准。` : "本地伴侣服务尚未连接；页面继续安全地使用本地规划模式。"}</span></div><button className="drawer-refresh" onClick={onRefresh}>刷新连接状态</button><div className="provider-list">{Object.entries(modelPresentation).map(([id, item]) => { const state = providerState(id); return <article key={id}><AgentAvatar src={item.avatar} size="sm" /><span><strong>{item.actor}</strong><small>{id}</small></span><em className={`provider-${state}`}>{providerLabel[state] ?? state}</em></article>; })}</div><div className="metric-placeholder"><ChartLineUp size={24} /><strong>暂无真实成本数据</strong><span>只有 Provider 返回可验证用量后才会展示，不使用演示数字代替账单。</span></div></div>}
      {type === "security" && <div className="drawer-content settings-list"><label><span><strong>本地关键步骤也确认</strong><small>外部发布、推送和电脑操作始终必须确认</small></span><input type="checkbox" checked={workspace.settings.requireApproval} onChange={(event) => onSettings({ requireApproval: event.target.checked })} /></label><label><span><strong>自动上下文交接</strong><small>只接受上下文仪表真实 usedPercent</small></span><input type="checkbox" checked={workspace.settings.autoContextHandoff} onChange={(event) => onSettings({ autoContextHandoff: event.target.checked })} /></label><label className="field-setting"><span><strong>交接阈值</strong><small>默认已用 80%</small></span><input type="number" min="50" max="99" value={workspace.settings.contextThreshold} onChange={(event) => onSettings({ contextThreshold: Number(event.target.value) })} /></label><label className="field-setting"><span><strong>项目预算上限</strong><small>人民币，仅作为本地门禁</small></span><input type="number" min="0" value={workspace.settings.budgetLimit} onChange={(event) => onSettings({ budgetLimit: Number(event.target.value) })} /></label><div className="notice-box safe"><ShieldCheck size={18} /><span>本地模式已锁定：不会读取 auth.json，不会写 Codex SQLite，也不会触碰 DeepSeek 代理。</span></div></div>}
      {type === "memory" && <div className="drawer-content"><button className="drawer-primary" onClick={onMemory}><FileText size={18} />生成本地记忆摘要</button><p className="drawer-help">这里只生成经过过滤的 Markdown 草稿；尚未写入 Obsidian。</p>{latestMemory ? <><div className="memory-title"><strong>{latestMemory.title}</strong><small>{project.memoryEntries.length} 条本地快照</small></div><pre className="memory-preview">{latestMemory.content}</pre></> : <div className="metric-placeholder"><FileCode size={24} /><strong>还没有记忆摘要</strong><span>生成后可检查内容，再决定是否写入 Obsidian。</span></div>}</div>}
    </aside>
  );
}

export function App() {
  const [workspace, setWorkspace] = useState(() => loadWorkspace(window.localStorage));
  const [mode, setModeState] = useState(() => window.localStorage.getItem("ai-command-center-mode") === "expert" ? "expert" : "novice");
  const [view, setView] = useState("chat");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(null);
  const [utility, setUtility] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [companion, setCompanion] = useState({ status: "checking", providers: [] });
  const searchRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => { saveWorkspace(window.localStorage, workspace); }, [workspace]);
  const refreshCompanion = useCallback(() => loadCompanionStatus().then(setCompanion), []);
  useEffect(() => { refreshCompanion(); }, [refreshCompanion]);
  const setMode = useCallback((nextMode) => { window.localStorage.setItem("ai-command-center-mode", nextMode); setModeState(nextMode); }, []);
  const selectedProject = useMemo(() => workspace.projects.find((project) => project.id === workspace.activeProjectId) ?? workspace.projects[0], [workspace]);
  const selectedRoom = useMemo(() => workspace.rooms.find((room) => room.id === workspace.activeRoomId) ?? workspace.rooms[0], [workspace]);
  const messages = selectedProject.rooms[selectedRoom.id] ?? [];
  const unreadCount = workspace.notifications.filter((item) => !item.read).length;

  const chooseProject = (id) => setWorkspace((current) => ({ ...current, activeProjectId: id, activeRoomId: "general" }));
  const chooseRoom = (id) => setWorkspace((current) => ({ ...current, activeRoomId: id }));
  const createProject = (input) => { setWorkspace((current) => createLocalProject(current, { ...input, id: crypto.randomUUID() })); setModal(null); setView("chat"); };
  const publish = (text) => setWorkspace((current) => publishLocalTask(current, { projectId: selectedProject.id, roomId: selectedRoom.id, taskId: crypto.randomUUID(), text }));
  const returnTask = (node) => setWorkspace((current) => recordRework(current, { projectId: selectedProject.id, roomId: selectedRoom.id, nodeId: node.id }));
  const assignTask = (modelId) => { const node = modal.node; setWorkspace((current) => reassignLocalTask(current, { projectId: selectedProject.id, roomId: selectedRoom.id, nodeId: node.id, modelId })); setModal(null); };
  const handleAttachment = (event) => { const file = event.target.files?.[0]; if (file) setWorkspace((current) => addAttachmentReference(current, { projectId: selectedProject.id, roomId: selectedRoom.id, name: file.name })); event.target.value = ""; };

  return (
    <main className={`app-shell mode-${mode} view-${view}`}>
      <Sidebar projects={workspace.projects} rooms={workspace.rooms} activeProjectId={selectedProject.id} activeRoomId={selectedRoom.id} query={query} setQuery={setQuery} searchRef={searchRef} onProject={chooseProject} onRoom={chooseRoom} onNewProject={() => setModal({ type: "project" })} utility={utility} setUtility={setUtility} />
      <section className="main-workspace">
        <header className="topbar">
          <div className="project-title"><span className="project-badge"><LockKey size={19} weight="fill" /></span><span><strong>{selectedRoom.name}</strong><small>{selectedProject.name} · 本地模式 · {selectedProject.tasks.length} 个任务</small></span></div>
          <div className="view-switch" aria-label="主视图"><button className={view === "chat" ? "active" : ""} onClick={() => setView("chat")}><UsersThree size={17} />群聊</button><button className={view === "workflow" ? "active" : ""} onClick={() => setView("workflow")}><Graph size={17} />任务图</button></div>
          <ModeSwitch mode={mode} setMode={setMode} />
          <div className="topbar-actions"><button aria-label="搜索" onClick={() => searchRef.current?.focus()}><MagnifyingGlass size={19} /></button><button aria-label="通知" className="notification-button" onClick={() => setShowNotifications((value) => !value)}><Bell size={19} />{unreadCount > 0 && <i className="notification-count">{unreadCount}</i>}</button><AgentAvatar src={avatars.reviewer} size="sm" alt="用户头像" /></div>
        </header>
        <div className="context-strip"><span className={`live-dot ${companion.status === "ok" ? "" : "offline"}`} /><strong>{selectedProject.name}</strong><span className="prototype-badge">{companion.status === "ok" ? "伴侣已连接" : "本地模式"}</span><span>阶段：{selectedProject.status}</span><span className="strip-spacer" />{mode === "expert" ? <><span><ChartLineUp size={15} />预算门禁 ¥{workspace.settings.budgetLimit}</span><span><Brain size={15} />上下文仪表：待连接</span></> : <span><ShieldCheck size={15} />未调用模型 · 外部操作受保护</span>}{view === "chat" && <button onClick={() => setView("workflow")}><ArrowsOut size={15} />全屏任务图</button>}</div>
        <div className="workspace-body">{view === "chat" && <ChatPanel mode={mode} messages={messages} onPublish={publish} onAttachment={() => fileRef.current?.click()} onMembers={() => setModal({ type: "members" })} onExplain={() => setModal({ type: "flow" })} />}<WorkflowPanel project={selectedProject} mode={mode} expanded={view === "workflow"} onReturn={returnTask} onReassign={(node) => setModal({ type: "reassign", node })} /></div>
        {utility && <UtilityDrawer type={utility} workspace={workspace} project={selectedProject} companion={companion} onClose={() => setUtility(null)} onSettings={(patch) => setWorkspace((current) => updateWorkspaceSettings(current, patch))} onMemory={() => setWorkspace((current) => createMemorySnapshot(current, selectedProject.id))} onRefresh={refreshCompanion} />}
        {showNotifications && <Notifications items={workspace.notifications} onClose={() => setShowNotifications(false)} onRead={() => setWorkspace((current) => markNotificationsRead(current))} />}
      </section>
      <input ref={fileRef} className="hidden-file-input" type="file" onChange={handleAttachment} />
      {modal?.type === "project" && <NewProjectModal onClose={() => setModal(null)} onCreate={createProject} />}
      {modal?.type === "members" && <MembersModal onClose={() => setModal(null)} />}
      {modal?.type === "flow" && <FlowModal onClose={() => setModal(null)} />}
      {modal?.type === "reassign" && <ReassignModal node={modal.node} onClose={() => setModal(null)} onAssign={assignTask} />}
    </main>
  );
}
