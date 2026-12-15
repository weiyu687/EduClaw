import { useEffect, useState } from 'react';
import { request, query } from './api';
type Profile = {
  id: string;
  name: string;
  description: string;
  prompt: string;
  workflow: string;
  skills: string[];
  tools: string[];
  documents: string[];
  version?: number;
  builtin?: boolean;
};
type View = {
  status: {
    update_available: boolean;
    latest_version?: number;
    profile_removed: boolean;
    missing: Record<string, string[]>;
  };
  profiles: Profile[];
  active: Profile | null;
  catalog: {
    skills: { id: string; name: string }[];
    tools: { name: string }[];
    documents: { id: string; name: string }[];
  };
};
const blank = (): Profile => ({
  id: '',
  name: '',
  description: '',
  prompt: '',
  workflow: '',
  skills: [],
  tools: [],
  documents: [],
});
export function Experts({
  token,
  session,
  onChange,
}: {
  token: string;
  session: string;
  onChange: () => void;
}) {
  const [data, setData] = useState<View>();
  const [draft, setDraft] = useState<Profile>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [remove, setRemove] = useState('');
  useEffect(() => {
    let live = true;
    async function refresh() {
      try {
        const value = await request<View>(token, '/api/experts?' + query(session));
        if (live) setData(value);
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : '读取失败');
      }
    }
    void refresh();
    const timer = setInterval(refresh, 2000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [token, session]);
  async function act(action: string, args: Record<string, unknown>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setData(
        await request<View>(token, '/api/experts', { session, action, arguments: args }, 60000),
      );
      setRemove('');
      if (action === 'save') {
        setDraft(undefined);
        setNotice('已保存领域配置，可在每次对话或任务输入时选择。');
      } else setNotice('领域配置已更新。');
      onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作失败');
    } finally {
      setBusy(false);
    }
  }
  function edit(profile: Profile, copy = false) {
    const { version: _, builtin: __, ...fields } = profile;
    setDraft({ ...fields, id: copy ? profile.id + '-custom' : profile.id });
    setNotice('');
  }
  function toggle(key: 'skills' | 'tools' | 'documents', id: string) {
    setDraft((x) =>
      x
        ? { ...x, [key]: x[key].includes(id) ? x[key].filter((v) => v !== id) : [...x[key], id] }
        : x,
    );
  }
  function exportProfile(profile: Profile) {
    const { version: _, builtin: __, ...fields } = profile;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(fields, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = profile.id + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importProfile(file: File) {
    try {
      if (file.size > 64000) throw new Error('领域配置最多 64 KB。');
      const value = JSON.parse(await file.text());
      if (
        !value ||
        typeof value !== 'object' ||
        Array.isArray(value) ||
        typeof value.id !== 'string' ||
        typeof value.name !== 'string' ||
        typeof value.description !== 'string' ||
        typeof value.prompt !== 'string' ||
        typeof value.workflow !== 'string' ||
        !['skills', 'tools', 'documents'].every(
          (k) => Array.isArray(value[k]) && value[k].every((x: unknown) => typeof x === 'string'),
        )
      )
        throw new Error('无效的领域配置格式。');
      setDraft(value);
      setNotice('已载入草稿，请检查提示词、技能、工具与资料，再保存。');
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法导入');
    }
  }
  return (
    <section aria-label="专家模式管理">
      <p>
        在这里创建和维护专家配置。实际使用时，直接在每次对话或任务输入区选择；配置本身不改变审批和文件权限。
      </p>
      <div className="expert-toolbar">
        <button className="primary" disabled={busy || !data} onClick={() => setDraft(blank())}>
          新建领域
        </button>
        <label>
          导入配置
          <input
            aria-label="导入领域配置"
            type="file"
            accept=".json"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importProfile(file);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      {draft ? (
        <form
          className="expert-form"
          onSubmit={(e) => {
            e.preventDefault();
            void act('save', { profile: draft });
          }}
        >
          <h3>编辑领域配置</h3>
          <label>
            领域 ID
            <input
              aria-label="领域 ID"
              required
              pattern="[a-z][a-z0-9_-]{1,47}"
              value={draft.id}
              onChange={(e) => setDraft({ ...draft, id: e.target.value })}
            />
          </label>
          <label>
            名称
            <input
              aria-label="领域名称"
              required
              maxLength={60}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          <label>
            说明
            <input
              maxLength={300}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </label>
          <label>
            角色与回答要求
            <textarea
              aria-label="领域提示词"
              required
              maxLength={3000}
              value={draft.prompt}
              onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
            />
          </label>
          <label>
            领域工作流程
            <textarea
              aria-label="领域工作流程"
              maxLength={2000}
              value={draft.workflow}
              onChange={(e) => setDraft({ ...draft, workflow: e.target.value })}
            />
          </label>
          {(['skills', 'tools', 'documents'] as const).map((key) => (
            <fieldset key={key}>
              <legend>
                {{ skills: '附加技能', tools: '任务工具范围', documents: '领域资料' }[key]}
              </legend>
              <p className="muted">
                {key === 'tools'
                  ? '未选择时沿用自动工具；选中后新任务只从这些已启用工具规划。不会自动授权执行。'
                  : key === 'documents'
                    ? '从资料库选择，开启该领域时自动用于检索，关闭后恢复手动挂载范围。'
                    : '与领域流程一起提供指导，不能扩大权限。'}
              </p>
              <div className="expert-options">
                {(data?.catalog[key] ?? []).map((row) => {
                  const id = String('id' in row ? row.id : row.name);
                  return (
                    <label key={id}>
                      <input
                        type="checkbox"
                        aria-label={key + ' ' + id}
                        checked={draft[key].includes(id)}
                        onChange={() => toggle(key, id)}
                      />
                      {row.name}
                    </label>
                  );
                })}
                {draft[key]
                  .filter(
                    (id) =>
                      !(data?.catalog[key] ?? []).some(
                        (row) => String('id' in row ? row.id : row.name) === id,
                      ),
                  )
                  .map((id) => (
                    <label key={id}>
                      <input
                        type="checkbox"
                        checked={draft[key].includes(id)}
                        aria-label={'移除不可用 ' + key + ' ' + id}
                        onChange={() => toggle(key, id)}
                      />
                      不可用：{id}（取消勾选以移除引用）
                    </label>
                  ))}
              </div>
            </fieldset>
          ))}
          <div className="expert-toolbar">
            <button className="primary" disabled={busy}>
              保存领域配置
            </button>
            <button type="button" className="secondary" onClick={() => setDraft(undefined)}>
              取消编辑
            </button>
          </div>
        </form>
      ) : (
        data?.profiles.map((profile) => (
          <article className="expert-card" key={profile.id}>
            <h3>
              {profile.name}{' '}
              <small>
                v{profile.version} · {profile.builtin ? '预设' : '自定义'}
              </small>
            </h3>
            <p>{profile.description}</p>
            <small>
              {profile.skills.length} 个技能 · {profile.tools.length || '自动'} 个任务工具 ·{' '}
              {profile.documents.length} 份资料
            </small>
            <details>
              <summary>查看提示词与流程</summary>
              <pre>{profile.prompt + '\n\n' + profile.workflow}</pre>
            </details>
            <div className="expert-toolbar">
              <button
                className="secondary"
                disabled={busy}
                onClick={() => edit(profile, profile.builtin)}
              >
                {' '}
                {profile.builtin ? '复制并定制' : '编辑'}
              </button>
              <button className="secondary" onClick={() => exportProfile(profile)}>
                导出
              </button>
              {!profile.builtin && (
                <button className="secondary" disabled={busy} onClick={() => setRemove(profile.id)}>
                  删除配置
                </button>
              )}
            </div>
            {remove === profile.id && (
              <div className="permission-review">
                <p>删除后无法再为新消息或任务选择；已经提交的请求保留当时的版本快照。</p>
                <button className="danger" onClick={() => void act('remove', { id: profile.id })}>
                  确认删除领域配置
                </button>
                <button className="secondary" onClick={() => setRemove('')}>
                  取消
                </button>
              </div>
            )}
          </article>
        ))
      )}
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
      <p className="muted">
        专家模式提供领域方法和证据，不保证专业资格或结论正确。新领域应使用代表性问题和真实任务验收。切换领域不清除当前聊天记忆；需要隔离历史时请新建对话。
      </p>
    </section>
  );
}
