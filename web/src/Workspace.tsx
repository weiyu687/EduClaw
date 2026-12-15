import { matchesCommand, searchCommand } from './commands';
import { Knowledge } from './Knowledge';
import { Experts } from './Experts';
import { Terminal } from './Terminal';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { RichText, CopyButton } from './RichText';
import { PanelDialog } from './PanelDialog';
import { Permissions } from './Permissions';
import { Projects } from './Projects';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { request, query, authorizedBlob } from './api';
import type { Action } from './api';

interface Command {
  command: string;
  aliases?: string[];
  title: string;
  description: string;
  action: string;
}
interface Catalog {
  skills: {
    id: string;
    name: string;
    description: string;
    version: string;
    content: string;
    truncated: boolean;
  }[];
  tools: {
    name: string;
    description: string;
    version: string;
    risk: string;
    plannable: boolean;
    inputSchema: unknown;
    output_schema: unknown;
  }[];
  commands: Command[];
}
interface Mounts {
  skills: string[];
  tools: string[];
}
interface MarketSkill {
  id: string;
  name: string;
  description: string;
  source: string;
  source_url: string;
  commit: string;
  installed: boolean;
}
interface ExpertProfile {
  id: string;
  name: string;
  description: string;
  version: number;
  builtin: boolean;
}
interface ExpertView {
  profiles: ExpertProfile[];
}
interface Attachment {
  id?: string;
  name: string;
  mime: string;
  bytes: number;
  data?: string;
}
interface Turn {
  id: string;
  text: string;
  answer: string | null;
  status: string;
  attachments?: Attachment[];
  proposal?: { goal: string; reason: string; expert?: ExpertProfile } | null;
  evidence?: { tool: string } | null;
}
interface Submission {
  id: string;
  goal: string;
  status: string;
  number: number | null;
  error: string | null;
}
interface Props {
  mode: 'chat' | 'task';
  onMode: (m: 'chat' | 'task') => void;
  onRefresh: () => void;
  token: string;
  session: string;
  onSession: (id: string) => void;
  onTask: (n: number) => void;
  onAction: (a: Action) => void;
  onView: (v: 'steps' | 'results') => void;
}

function ChatImage({ token, session, item }: { token: string; session: string; item: Attachment }) {
  const [url, setUrl] = useState(item.data ? `data:${item.mime};base64,${item.data}` : '');
  useEffect(() => {
    if (item.data || !item.id) return;
    let active = true;
    let object = '';
    authorizedBlob(
      token,
      '/api/chat/attachment?' + new URLSearchParams({ session, id: item.id }).toString(),
    )
      .then((blob) => {
        if (active) {
          object = URL.createObjectURL(blob);
          setUrl(object);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (object) URL.revokeObjectURL(object);
    };
  }, [token, session, item.id, item.data, item.mime]);
  return url ? (
    <img src={url} alt={item.name} />
  ) : (
    <span className="image-loading">正在读取 {item.name}…</span>
  );
}

export function Workspace({
  token,
  session,
  onSession,
  onTask,
  onAction,
  onView,
  mode,
  onMode,
  onRefresh,
}: Props) {
  const [experts, setExperts] = useState<ExpertProfile[]>([]);
  const [selectedExpert, setSelectedExpert] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [catalog, setCatalog] = useState<Catalog>();
  const [saved, setSaved] = useState<Mounts>({ skills: [], tools: [] });
  const [panel, setPanel] = useState<
    | 'projects'
    | 'skills'
    | 'tools'
    | 'help'
    | 'permissions'
    | 'terminal'
    | 'library'
    | 'memory'
    | 'experts'
    | 'none'
  >('none');
  const [project, setProject] = useState<{ id: string; name: string } | null>(null);
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [search, setSearch] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [skillView, setSkillView] = useState<'local' | 'online'>('local');
  const [skillFilter, setSkillFilter] = useState<'all' | 'joined'>('all');
  const [marketQuery, setMarketQuery] = useState('');
  const [market, setMarket] = useState<MarketSkill[] | null>(null);
  const [marketBusy, setMarketBusy] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const followReply = useRef(true);
  const lastRendered = useRef('');
  const chatScroll = useRef(0);
  const visibleMode = useRef(mode);
  const focusTask = useRef(false);
  useLayoutEffect(() => {
    visibleMode.current = mode;
    if (mode === 'chat')
      window.scrollTo({
        top: followReply.current ? document.documentElement.scrollHeight : chatScroll.current,
        behavior: 'instant',
      });
    if (mode === 'task' && focusTask.current) {
      focusTask.current = false;
      input.current?.focus({ preventScroll: true });
      input.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [mode]);
  useEffect(() => {
    const update = () => {
      if (visibleMode.current !== 'chat') return;
      chatScroll.current = window.scrollY;
      followReply.current =
        document.documentElement.scrollHeight - window.scrollY - window.innerHeight < 240;
    };
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => {
    const last = turns[turns.length - 1];
    const signature = last ? last.id + last.status + (last.answer ?? '') : '';
    if (signature !== lastRendered.current) {
      lastRendered.current = signature;
      if (mode === 'chat' && last && followReply.current)
        requestAnimationFrame(() => input.current?.scrollIntoView({ block: 'end' }));
    }
  }, [turns, mode]);
  useEffect(() => {
    if (input.current) {
      input.current.style.height = 'auto';
      input.current.style.height = Math.min(input.current.scrollHeight, 220) + 'px';
    }
  }, [text]);
  useEffect(() => {
    setCatalogSearch('');
  }, [panel]);
  useEffect(() => {
    if (panel === 'skills' && skillView === 'online' && ready && market === null)
      void searchMarket();
  }, [panel, skillView, ready, session, market]);
  const identity = useRef<
    { session: string; text: string; expert: string; images: string; id: string } | undefined
  >(undefined);
  useEffect(() => {
    let live = true;
    if (token)
      request<Catalog>(token, '/api/catalog')
        .then((x) => {
          if (live) setCatalog(x);
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    return () => {
      live = false;
    };
  }, [token]);
  useEffect(() => {
    if (panel !== 'skills' || !session) return;
    let live = true;
    setMarket(null);
    Promise.all([
      request<Catalog>(token, '/api/catalog'),
      request<Mounts>(token, '/api/mounts?' + query(session)),
    ])
      .then(([skills, mounts]) => {
        if (live) {
          setCatalog(skills);
          setSaved(mounts);
        }
      })
      .catch((e) => {
        if (live) setError(e instanceof Error ? e.message : '无法读取技能库。');
      });
    return () => {
      live = false;
    };
  }, [panel, session, token]);
  useEffect(() => {
    let live = true;
    setSelectedExpert('');
    setExperts([]);
    setAttachments([]);
    setReady(false);
    setSubmissions([]);
    setError('');
    setNotice('');
    if (!session) {
      setProject(null);
      setSaved({ skills: [], tools: [] });
      return;
    }
    request<Mounts>(token, '/api/mounts?' + query(session))
      .then((x) => {
        if (live) {
          setSaved(x);
          setReady(true);
        }
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    request<{ current: { id: string; name: string } | null }>(
      token,
      '/api/projects?' + query(session),
    )
      .then((x) => {
        if (live) setProject(x.current);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    request<ExpertView>(token, '/api/experts?' + query(session))
      .then((x) => {
        if (live) setExperts(x.profiles);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    async function poll() {
      try {
        const [rows, history] = await Promise.all([
          request<Submission[]>(token, '/api/submissions?' + query(session)),
          request<Turn[]>(token, '/api/chat?' + query(session)),
        ]);
        if (live) {
          setSubmissions(rows);
          setTurns(history);
        }
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : '无法读取提交记录');
      }
    }
    void poll();
    const timer = setInterval(poll, 2000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [session, token]);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作失败，请核查状态。');
    } finally {
      setBusy(false);
    }
  }
  async function newSession() {
    await run(async () => {
      const row = await request<{ session: string }>(token, '/api/session', {
        project_id: project?.id ?? null,
      });
      onSession(row.session);
    });
  }
  async function refreshExperts() {
    const row = await request<ExpertView>(token, '/api/experts?' + query(session));
    setExperts(row.profiles);
    if (selectedExpert && !row.profiles.some((x) => x.id === selectedExpert)) setSelectedExpert('');
    onRefresh();
  }
  async function setSkillMount(id: string, enabled: boolean) {
    if (!session) return;
    await run(async () => {
      const skills = enabled ? [...saved.skills, id] : saved.skills.filter((item) => item !== id);
      const row = await request<Mounts>(token, '/api/mounts', {
        session,
        skills,
        tools: saved.tools,
      });
      setSaved(row);
      setNotice(enabled ? '已加入当前会话，后续任务可使用。' : '已从当前会话移除。');
    });
  }
  async function searchMarket(refresh = false) {
    if (!session) return;
    setMarketBusy(true);
    setError('');
    try {
      const params = new URLSearchParams({ session, q: marketQuery });
      if (refresh) params.set('refresh', '1');
      const result = await request<{ items: MarketSkill[] }>(
        token,
        '/api/skill-market?' + params.toString(),
        undefined,
        60000,
      );
      setMarket(result.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法检索在线 Skill。');
    } finally {
      setMarketBusy(false);
    }
  }
  async function installSkill(id: string) {
    if (!session) return;
    setMarketBusy(true);
    setError('');
    try {
      const result = await request<{ catalog: Catalog; mounts: Mounts; skill: { name: string } }>(
        token,
        '/api/skill-market',
        { session, id },
        120000,
      );
      setCatalog(result.catalog);
      setSaved(result.mounts);
      setMarket(
        (rows) => rows?.map((row) => (row.id === id ? { ...row, installed: true } : row)) ?? null,
      );
      setNotice(`已安装并加入当前会话：${result.skill.name}。`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '安装失败。');
    } finally {
      setMarketBusy(false);
    }
  }
  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    setError('');
    try {
      const chosen = Array.from(files);
      if (attachments.length + chosen.length > 4) throw new Error('每次最多上传 4 张图片。');
      const allowed = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
      if (chosen.some((file) => !allowed.has(file.type)))
        throw new Error('仅支持 PNG、JPEG、WebP 和 GIF 图片。');
      if (chosen.some((file) => file.size > 5 * 1024 * 1024))
        throw new Error('每张图片须小于 5 MB。');
      if (
        attachments.reduce((sum, item) => sum + item.bytes, 0) +
          chosen.reduce((sum, file) => sum + file.size, 0) >
        8 * 1024 * 1024
      )
        throw new Error('本次图片总大小不能超过 8 MB。');
      const next = await Promise.all(
        chosen.map(
          (file) =>
            new Promise<Attachment>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () =>
                resolve({
                  name: file.name,
                  mime: file.type,
                  bytes: file.size,
                  data: String(reader.result).split(',', 2)[1],
                });
              reader.onerror = () => reject(new Error('无法读取图片。'));
              reader.readAsDataURL(file);
            }),
        ),
      );
      setAttachments((current) => [...current, ...next]);
      identity.current = undefined;
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法添加图片。');
    }
  }
  async function command(c: Command) {
    if (c.action === 'cli') {
      setNotice(`${c.command}：${c.description} 此指令目前需在 CLI 使用。`);
      return;
    }
    setText('');
    if (c.action === 'chat' || c.action === 'task_mode') {
      setPanel('none');
      onMode(c.action === 'chat' ? 'chat' : 'task');
      return;
    }
    if (c.action === 'new') {
      setPanel('none');
      await newSession();
      return;
    }
    if (
      c.action === 'projects' ||
      c.action === 'experts' ||
      c.action === 'library' ||
      c.action === 'permissions' ||
      c.action === 'memory' ||
      c.action === 'skills' ||
      c.action === 'tools' ||
      c.action === 'help' ||
      c.action === 'terminal'
    ) {
      setPanel(c.action);
      return;
    }
    if (c.action === 'tasks') {
      setPanel('none');
      onView('steps');
      return;
    }
    if (c.action === 'steps' || c.action === 'results') {
      setPanel('none');
      onView(c.action);
      return;
    }
    setPanel('none');
    onAction(c.action as Action);
  }
  async function submit() {
    followReply.current = true;
    if (text.trim().startsWith('/')) {
      const c = catalog?.commands.find((c) => matchesCommand(c, text));
      if (c) await command(c);
      else setError('未知指令，请从下方指令列表选择。');
      return;
    }
    await run(async () => {
      const goal = text.trim() || (attachments.length ? '请分析这些图片。' : '');
      const images = attachments
        .map((item) => `${item.name}:${item.bytes}:${item.data?.slice(-24)}`)
        .join('|');
      if (
        !identity.current ||
        identity.current.session !== session ||
        identity.current.text !== goal ||
        identity.current.expert !== selectedExpert ||
        identity.current.images !== images
      ) {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        identity.current = {
          session,
          text: goal,
          expert: selectedExpert,
          images,
          id: Array.from(bytes, (x) => x.toString(16).padStart(2, '0')).join(''),
        };
      }
      const expert_id = selectedExpert || null;
      if (mode === 'chat') {
        const sent = attachments;
        await request(
          token,
          '/api/chat',
          {
            session,
            text: goal,
            request_id: identity.current.id,
            expert_id,
            attachments: sent.map(({ name, mime, data }) => ({ name, mime, data })),
          },
          30000,
        );
        setText('');
        setAttachments([]);
        identity.current = undefined;
        setTurns((rows) => [
          ...rows,
          { id: 'pending', text: goal, answer: null, status: 'generating', attachments: sent },
        ]);
        onRefresh();
        return;
      }
      const row = await request<Submission>(token, '/api/submit', {
        session,
        text: goal,
        request_id: identity.current.id,
        expert_id,
      });
      setSubmissions((rows) => [row, ...rows.filter((x) => x.id !== row.id)]);
      setText('');
      identity.current = undefined;
      setNotice('目标已提交，自动选择工具并推进低风险步骤；需要额外权限时会暂停。');
    });
  }
  const filtered = (catalog?.commands ?? []).filter((c) =>
    searchCommand(c, text.trimStart().startsWith('/') ? text : search),
  );
  const matches = (value: string) => value.toLowerCase().includes(catalogSearch.toLowerCase());
  const pending = turns.some((t) => t.status === 'generating');
  const sendDisabled =
    !ready ||
    busy ||
    (mode === 'task' ? !text.trim() : (!text.trim() && !attachments.length) || pending);
  function prepareTask(proposal: NonNullable<Turn['proposal']>, expertId = '') {
    setText(proposal.goal);
    setSelectedExpert(expertId);
    identity.current = undefined;
    focusTask.current = true;
    onMode('task');
  }
  const prompts = [
    {
      icon: 'spark',
      title: '设计一节课',
      description: '安排活动、提问和随堂检查',
      text: '为五年级设计一节 40 分钟的异分母分数加法课。用一个生活情境导入，安排同伴讨论，最后给一道随堂检查题和参考答案。',
      mode: 'chat',
    },
    {
      icon: 'chat',
      title: '起草家长通知',
      description: '把事项和准备清单写清楚',
      text: '为班级阅读分享会起草一则简短的家长通知，提醒学生带一本喜欢的书和一张阅读卡。时间和地点留空待填。',
      mode: 'chat',
    },
    {
      icon: 'image',
      title: '讲评作业图片',
      description: '找出易错点，设计订正追问',
      text: '请根据我上传的已去标识作业图片，指出第一处错误，给出一个引导学生自己订正的问题。看不清的地方请标明。',
      mode: 'chat',
    },
    {
      icon: 'folder',
      title: '分析班级学情',
      description: '核对成绩表，整理共性难点',
      text: '读取工作目录中已去标识的成绩表（请填写文件绝对路径），检查重复记录和缺考标记，按题汇总正确率并注明分母。列出需要讲评的知识点和补救练习，不输出个人排名。',
      mode: 'task',
    },
  ];
  return (
    <section className={'workspace-console mode-' + mode} aria-label="任务输入与能力配置">
      {document.getElementById('sidebar-controls') &&
        createPortal(
          <nav className="side-controls" aria-label="工作空间管理">
            <button
              className="new-chat"
              aria-label="＋ 新建对话"
              disabled={busy}
              onClick={() => void newSession()}
            >
              <Icon name="plus" />
              <span>新建对话</span>
              <kbd>NEW</kbd>
            </button>
            <button
              aria-label="◯ 对话与任务"
              aria-pressed={panel === 'none'}
              onClick={() => setPanel('none')}
            >
              <Icon name="chat" />
              <span>对话与任务</span>
            </button>
            <div className="nav-section-label">工作空间</div>
            <button
              aria-label="项目工作区"
              aria-pressed={panel === 'projects'}
              onClick={() => setPanel('projects')}
            >
              <Icon name="folder" />
              <span>项目</span>
              <small>{project?.name ?? '未加入'}</small>
            </button>
            <button
              aria-label="资料库"
              aria-pressed={panel === 'library'}
              onClick={() => setPanel('library')}
            >
              <Icon name="book" />
              <span>资料库</span>
            </button>
            <button
              aria-label="会话记忆"
              aria-pressed={panel === 'memory'}
              onClick={() => setPanel('memory')}
            >
              <Icon name="chat" />
              <span>会话记忆</span>
            </button>
            <button
              aria-label="专家配置"
              aria-pressed={panel === 'experts'}
              disabled={!session}
              onClick={() => setPanel('experts')}
            >
              <Icon name="spark" />
              <span>专家配置</span>
            </button>
            <button
              aria-label={'◇ 技能管理 · ' + saved.skills.length}
              aria-pressed={panel === 'skills'}
              onClick={() => setPanel('skills')}
            >
              <Icon name="spark" />
              <span>技能库</span>
              <small>{saved.skills.length || '发现'}</small>
            </button>
            <button
              aria-label="⚒ 工具管理 · 自动"
              aria-pressed={panel === 'tools'}
              onClick={() => setPanel('tools')}
            >
              <Icon name="tools" />
              <span>工具库</span>
              <small>自动</small>
            </button>
            <button
              aria-label="终端"
              aria-pressed={panel === 'terminal'}
              onClick={() => setPanel('terminal')}
            >
              <Icon name="command" />
              <span>终端</span>
              <small>PowerShell</small>
            </button>
            <button
              aria-label="▣ 工具与文件权限"
              aria-pressed={panel === 'permissions'}
              onClick={() => setPanel('permissions')}
            >
              <Icon name="shield" />
              <span>权限与文件</span>
            </button>
            <button
              aria-label="/ 指令说明"
              aria-pressed={panel === 'help'}
              onClick={() => setPanel('help')}
            >
              <Icon name="command" />
              <span>指令指南</span>
            </button>
          </nav>,
          document.getElementById('sidebar-controls')!,
        )}
      {mode === 'chat' && (
        <section className="chat-history" aria-label="对话记录">
          {!turns.length && (
            <div className="chat-welcome">
              <div className="welcome-emblem">
                <Icon name="spark" size={30} />
              </div>
              <span className="eyebrow">EDUCLAW</span>
              <h2>老师，今天想准备什么？</h2>
              <p>告诉我年级、学科和教学目标，或从下面的示例开始。</p>
              <div className="starter-grid">
                {prompts.map((p) => (
                  <button
                    key={p.title}
                    disabled={!session}
                    onClick={() => {
                      setText(p.text);
                      onMode(p.mode as 'chat' | 'task');
                      input.current?.focus();
                    }}
                  >
                    <Icon name={p.icon} />
                    <strong>{p.title}</strong>
                    <span>{p.description}</span>
                    <Icon name="chevron" size={15} />
                  </button>
                ))}
              </div>
            </div>
          )}
          {turns.map((t) => (
            <article key={t.id}>
              <div className="chat-user">
                <strong className="sr-only">你</strong>
                {!!t.attachments?.length && (
                  <div className="chat-images">
                    {t.attachments.map((item, index) => (
                      <ChatImage
                        key={item.id ?? item.name + index}
                        token={token}
                        session={session}
                        item={item}
                      />
                    ))}
                  </div>
                )}
                <p>{t.text}</p>
              </div>
              <div className="chat-assistant">
                <div className="assistant-identity">
                  <span>
                    <Icon name="spark" size={18} />
                  </span>
                  <strong>EduClaw</strong>
                  <small>教师个人助手</small>
                </div>
                {t.answer ? (
                  <>
                    {t.evidence && (
                      <span className="search-badge">
                        <Icon name="globe" size={14} />
                        {t.evidence.tool === 'library_search' ? '已检索资料库' : '已检索公开资料'}
                      </span>
                    )}
                    <RichText text={t.answer} />
                    {t.proposal && (
                      <div className="task-proposal">
                        <strong>建议创建任务</strong>
                        <p>{t.proposal.reason}</p>
                        <pre className="proposal-goal" aria-label="建议任务内容">
                          {t.proposal.goal}
                        </pre>
                        <div className="proposal-actions">
                          {t.proposal.expert && (
                            <button
                              className="primary"
                              onClick={() => prepareTask(t.proposal!, t.proposal!.expert!.id)}
                            >
                              使用{t.proposal.expert.name}开始任务
                            </button>
                          )}
                          <button className="secondary" onClick={() => prepareTask(t.proposal!)}>
                            以通用模式准备任务
                          </button>
                        </div>
                        {t.proposal.expert && (
                          <small>推荐专家：{t.proposal.expert.description}</small>
                        )}
                        <small>不会自动执行，你可以先修改目标和专家模式。</small>
                      </div>
                    )}
                    <CopyButton text={t.answer} label="复制回复" />
                  </>
                ) : (
                  <p className={t.status === 'generating' ? 'thinking' : ''} role="status">
                    {t.status === 'generating'
                      ? '正在回复…'
                      : t.status === 'interrupted'
                        ? '回复已中断，请重新发送消息。'
                        : '回复失败，请检查连接后重新发送。'}
                  </p>
                )}
              </div>
            </article>
          ))}
        </section>
      )}
      {mode === 'task' && (
        <div className="task-intro">
          <span className="eyebrow">教学任务</span>
          <h2>这次要处理哪些教学材料？</h2>
          <p>写明资料路径和预期结果。提交前请移除学生姓名、学号等个人信息。</p>
        </div>
      )}
      {project && (
        <div className="project-context">
          <Icon name="folder" size={14} />
          <span>{project.name}</span>
          <button onClick={() => setPanel('projects')}>项目设置</button>
        </div>
      )}
      <label className="expert-picker">
        <span>专家模式</span>
        <select
          aria-label={mode === 'chat' ? '本次对话专家模式' : '本次任务专家模式'}
          disabled={!session || busy}
          value={selectedExpert}
          onChange={(e) => {
            setSelectedExpert(e.target.value);
            identity.current = undefined;
          }}
        >
          <option value="">通用模式</option>
          {experts.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.name} · v{profile.version}
            </option>
          ))}
        </select>
        <button type="button" className="secondary" onClick={() => setPanel('experts')}>
          管理配置
        </button>
      </label>
      <div className="composer">
        <div className="composer-heading">
          <span>
            <Icon name={mode === 'chat' ? 'chat' : 'spark'} size={15} />
            {mode === 'chat' ? '与教学助手对话' : '描述要完成的目标'}
          </span>
          <span className="composer-count">{text.length ? text.length + ' / 4000' : ''}</span>
        </div>
        {!!attachments.length && (
          <div className="attachment-drafts" aria-label="待发送图片">
            {attachments.map((item, index) => (
              <div className="attachment-draft" key={item.name + index}>
                <ChatImage token={token} session={session} item={item} />
                <span>{item.name}</span>
                <button
                  type="button"
                  aria-label={'移除 ' + item.name}
                  onClick={() => {
                    setAttachments((rows) => rows.filter((_, i) => i !== index));
                    identity.current = undefined;
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <textarea
          ref={input}
          aria-label="任务输入"
          value={text}
          maxLength={4000}
          rows={2}
          placeholder={
            session
              ? mode === 'chat'
                ? '输入教学问题，或上传已遮盖个人信息的图片…'
                : '描述目标、目录、约束和验收标准…'
              : '点击“新建对话”开始使用…'
          }
          disabled={!session || busy}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing &&
              e.keyCode !== 229
            ) {
              e.preventDefault();
              if (!sendDisabled) void submit();
            }
          }}
        />
        <div className="composer-toolbar">
          <div className="capability-buttons" aria-label="快捷挂载">
            {mode === 'chat' && (
              <label className="composer-chip image-upload" aria-label="上传图片">
                <Icon name="image" size={15} />
                图片
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  disabled={!session || busy || attachments.length >= 4}
                  onChange={(e) => {
                    void addImages(e.currentTarget.files);
                    e.currentTarget.value = '';
                  }}
                />
              </label>
            )}
            <button
              className="composer-chip"
              aria-label={'技能 · ' + saved.skills.length}
              onClick={() => setPanel('skills')}
            >
              <Icon name="spark" size={15} />
              技能{saved.skills.length > 0 && <small>{saved.skills.length}</small>}
            </button>
            <button
              className="composer-chip"
              aria-label="工具 · 自动"
              onClick={() => setPanel('tools')}
            >
              <Icon name="tools" size={15} />
              自动工具
            </button>
            <button
              className="composer-chip slash-chip"
              aria-label="/ 指令说明"
              onClick={() => setPanel('help')}
            >
              /
            </button>
          </div>
          <button
            className="send-button"
            aria-label={
              busy
                ? '提交中…'
                : text.startsWith('/')
                  ? '选择指令'
                  : mode === 'chat'
                    ? '发送消息 ↑'
                    : '提交任务 ↑'
            }
            disabled={sendDisabled}
            onClick={() => void submit()}
          >
            <Icon name="arrow" size={20} />
          </button>
        </div>
      </div>
      <div className="composer-note">
        <span>
          {mode === 'chat' ? '直接提问 · 按需搜索公开资料' : '低风险自动执行 · 重要操作由你确认'}
        </span>
        <span>Enter 发送 · Shift + Enter 换行</span>
      </div>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      {notice && panel === 'none' && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <PanelDialog
        open={panel !== 'none'}
        title={
          {
            projects: '项目工作区',
            skills: '技能库',
            tools: '工具库',
            permissions: '权限与文件',
            terminal: '终端',
            library: '资料库',
            memory: '会话记忆',
            experts: '专家模式',
            help: '指令指南',
            none: '',
          }[panel]
        }
        onClose={() => setPanel('none')}
      >
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
        {(panel === 'library' || panel === 'memory') && (
          <Knowledge key={session + panel} token={token} session={session} kind={panel} />
        )}
        {panel === 'projects' && (
          <Projects
            key={session}
            token={token}
            session={session}
            onChange={(value) => {
              setProject(value);
              onRefresh();
            }}
          />
        )}
        {panel === 'experts' && (
          <Experts
            key={session}
            token={token}
            session={session}
            onChange={() => void refreshExperts()}
          />
        )}
        {panel === 'terminal' && (
          <Terminal
            token={token}
            session={session}
            onTask={(n) => {
              setPanel('none');
              onTask(n);
            }}
          />
        )}
        {panel === 'permissions' && <Permissions token={token} session={session} />}
        {panel === 'skills' && (
          <div className="capability-panel">
            <p className="muted">
              浏览工作方法并加入当前会话。新任务会参考你加入的 Skill；加入不会扩大工具权限。
            </p>
            <div className="skill-view-tabs" role="group" aria-label="技能来源">
              <button
                className={skillView === 'local' ? 'active' : ''}
                aria-pressed={skillView === 'local'}
                onClick={() => setSkillView('local')}
              >
                已安装 <span>{catalog?.skills.length ?? 0}</span>
              </button>
              <button
                className={skillView === 'online' ? 'active' : ''}
                aria-pressed={skillView === 'online'}
                onClick={() => setSkillView('online')}
              >
                在线发现 <span>{market?.length ?? '·'}</span>
              </button>
            </div>
            {skillView === 'local' ? (
              <>
                <div className="skill-browse-controls">
                  <div className="catalog-search">
                    <Icon name="search" />
                    <input
                      aria-label="搜索已安装 Skill"
                      placeholder="按名称或用途搜索…"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                    />
                  </div>
                  <div className="skill-filter" role="group" aria-label="技能筛选">
                    <button
                      aria-pressed={skillFilter === 'all'}
                      onClick={() => setSkillFilter('all')}
                    >
                      全部
                    </button>
                    <button
                      aria-pressed={skillFilter === 'joined'}
                      onClick={() => setSkillFilter('joined')}
                    >
                      已加入 {saved.skills.length}
                    </button>
                  </div>
                </div>
                <div className="capability-grid">
                  {catalog?.skills
                    .filter(
                      (s) =>
                        matches(s.name + s.id + s.description) &&
                        (skillFilter === 'all' || saved.skills.includes(s.id)),
                    )
                    .map((s) => (
                      <article
                        className={
                          'capability-card ' + (saved.skills.includes(s.id) ? 'is-selected' : '')
                        }
                        key={s.id}
                      >
                        <div className="capability-top">
                          <span className="capability-symbol">
                            <Icon name="spark" />
                          </span>
                          <span className="pill">
                            {saved.skills.includes(s.id)
                              ? '当前会话已加入'
                              : s.id.startsWith('anthropic-')
                                ? '在线安装'
                                : '内置 Skill'}
                          </span>
                        </div>
                        <h3>{s.name}</h3>
                        <p>{s.description}</p>
                        <details>
                          <summary>浏览 Skill 内容</summary>
                          <RichText text={s.content} />
                          {s.truncated && <p>展示前 16000 字。</p>}
                        </details>
                        <button
                          className={
                            saved.skills.includes(s.id)
                              ? 'secondary skill-join'
                              : 'primary skill-join'
                          }
                          disabled={!ready || busy || marketBusy}
                          onClick={() => void setSkillMount(s.id, !saved.skills.includes(s.id))}
                        >
                          {saved.skills.includes(s.id) ? '移出当前会话' : '加入当前会话'}
                        </button>
                      </article>
                    ))}
                </div>
                {catalog &&
                  !catalog.skills.some(
                    (s) =>
                      matches(s.name + s.id + s.description) &&
                      (skillFilter === 'all' || saved.skills.includes(s.id)),
                  ) && <p className="empty">没有匹配的 Skill，试试其他关键词或在线发现。</p>}
              </>
            ) : (
              <section className="skill-market">
                <div className="section-heading">
                  <div>
                    <h3>发现更多 Skill</h3>
                    <p className="muted">精选官方公开目录。可查看来源，再安装并加入当前会话。</p>
                  </div>
                </div>
                <div className="skill-market-controls">
                  <input
                    aria-label="搜索在线 Skill"
                    placeholder="搜索设计、文档、测试、MCP…"
                    value={marketQuery}
                    onChange={(e) => setMarketQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void searchMarket();
                    }}
                  />
                  <button
                    className="primary"
                    disabled={!ready || marketBusy}
                    onClick={() => void searchMarket()}
                  >
                    {marketBusy ? '连接中…' : '搜索网络'}
                  </button>
                  <button
                    className="secondary"
                    disabled={!ready || marketBusy}
                    onClick={() => void searchMarket(true)}
                  >
                    刷新源
                  </button>
                </div>
                {marketBusy && market === null && (
                  <p role="status" className="muted">
                    正在读取在线 Skill 目录…
                  </p>
                )}
                {market && (
                  <div className="skill-market-results">
                    {market.map((skill) => (
                      <article className="capability-card" key={skill.id}>
                        <div className="capability-top">
                          <span className="capability-symbol">
                            <Icon name="spark" />
                          </span>
                          <span className="pill">
                            {saved.skills.includes(skill.id)
                              ? '当前会话已加入'
                              : skill.installed
                                ? '本机已安装'
                                : '官方源'}
                          </span>
                        </div>
                        <h3>{skill.name}</h3>
                        <p>{skill.description}</p>
                        <small>
                          {skill.source} · {skill.commit.slice(0, 8)}
                        </small>
                        <div className="skill-market-actions">
                          <a href={skill.source_url} target="_blank" rel="noreferrer">
                            查看来源
                          </a>
                          <button
                            className="secondary"
                            disabled={marketBusy || busy || saved.skills.includes(skill.id)}
                            onClick={() =>
                              void (skill.installed
                                ? setSkillMount(skill.id, true)
                                : installSkill(skill.id))
                            }
                          >
                            {saved.skills.includes(skill.id)
                              ? '已加入'
                              : skill.installed
                                ? '加入当前会话'
                                : '安装并加入'}
                          </button>
                        </div>
                      </article>
                    ))}
                    {!market.length && <p className="empty">没有找到匹配的 Skill。</p>}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
        {panel === 'tools' && (
          <div className="capability-panel">
            <div className="section-heading">
              <p>按任务自动选择工具；权限可在侧栏设置。</p>
            </div>
            <div className="catalog-search">
              <Icon name="search" />
              <input
                aria-label="搜索工具"
                placeholder="搜索工具名称或用途"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
              />
            </div>
            <div className="capability-grid">
              {catalog?.tools
                .filter((t) => matches(t.name + t.description))
                .map((t) => (
                  <article className="capability-card" key={t.name}>
                    <div className="capability-top">
                      <span className="capability-symbol">
                        <Icon
                          name={
                            t.risk === 'public_read'
                              ? 'globe'
                              : t.risk === 'path_read'
                                ? 'file'
                                : 'tools'
                          }
                        />
                      </span>
                      <span className="pill">{t.plannable ? '自动选择' : '扩展能力'}</span>
                    </div>
                    <h3>{t.name}</h3>
                    <p>{t.description}</p>
                    <details>
                      <summary>参数与结果格式</summary>
                      <pre>
                        {JSON.stringify({ input: t.inputSchema, output: t.output_schema }, null, 2)}
                      </pre>
                    </details>
                  </article>
                ))}
            </div>
            {catalog && !catalog.tools.some((t) => matches(t.name + t.description)) && (
              <p className="empty">没有匹配的工具。</p>
            )}
          </div>
        )}
        {panel === 'help' && (
          <div className="command-panel">
            <p className="muted">更快地找到操作，不必记住所有指令。</p>
            <input
              aria-label="搜索指令"
              placeholder="搜索指令或用途…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="command-list">
              {filtered.map((c) => (
                <button
                  className="command-item"
                  key={c.command}
                  disabled={busy}
                  onClick={() => void command(c)}
                >
                  <code>{c.command}</code>
                  <span>
                    <strong>{c.title}</strong>
                    <small>{c.aliases?.join(' · ')}</small>
                    <small>{c.description}</small>
                  </span>
                  <em>{c.action === 'cli' ? 'CLI' : '工作台'}</em>
                </button>
              ))}
              {!filtered.length && <p className="empty">没有匹配指令。</p>}
            </div>
          </div>
        )}
      </PanelDialog>
      {text.trimStart().startsWith('/') && panel === 'none' && (
        <div className="command-panel inline-commands">
          <h3>选择指令</h3>
          <div className="command-list">
            {filtered.map((c) => (
              <button className="command-item" key={c.command} onClick={() => void command(c)}>
                <code>{c.command}</code>
                <span>
                  {c.title} {c.aliases?.join(' · ')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {mode === 'task' && !!submissions.length && (
        <details className="submission-list" open>
          <summary>
            最近提交 <span>{submissions.length}</span>
          </summary>
          {submissions.slice(0, 5).map((s) => (
            <div key={s.id}>
              <span>{s.goal}</span>
              <strong className={'submission-state ' + s.status}>
                {
                  (
                    {
                      planning: '规划中',
                      ready: '计划已创建',
                      failed: '规划失败',
                      interrupted: '规划中断',
                    } as Record<string, string>
                  )[s.status]
                }
              </strong>
              {s.number !== null && (
                <button className="secondary" onClick={() => onTask(s.number!)}>
                  查看任务
                </button>
              )}
              {s.error && <p role="alert">{s.error}</p>}
              {s.status === 'interrupted' && (
                <p>服务已重启，未自动重试。请核查任务列表后再提交。</p>
              )}
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
