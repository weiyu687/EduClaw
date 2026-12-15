import { useEffect, useState } from 'react';
import { request, query } from './api';
interface Data {
  autonomy: string;
  workspace: string;
  tools: { name: string; mode: string; risk: string }[];
  files: { id: number; path: string; scope: string; remaining: number | null }[];
}
interface Review {
  ticket: string;
  path: string;
  scope: string;
  directory: boolean;
}
export function Permissions({ token, session }: { token: string; session: string }) {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [autonomyReview, setAutonomyReview] = useState(false);
  const [path, setPath] = useState('');
  const [scope, setScope] = useState('once');
  const [review, setReview] = useState<Review>();
  useEffect(() => {
    let live = true;
    setAutonomyReview(false);
    setData(undefined);
    if (session)
      request<Data>(token, '/api/permissions?' + query(session))
        .then((x) => {
          if (live) setData(x);
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    return () => {
      live = false;
    };
  }, [token, session]);
  async function change(kind: string, value: string | number, mode: string) {
    setBusy(true);
    setError('');
    try {
      const result = await request<Data | Review>(token, '/api/permissions', {
        session,
        kind,
        value,
        mode,
      });
      if ('ticket' in result) setReview(result);
      else {
        setData(result);
        setReview(undefined);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '权限修改失败');
      setReview(undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="permissions-panel" aria-label="权限管理">
      <h2>工具与文件权限</h2>
      <p>
        审批模式仅影响当前对话；工具禁用设置适用于所有对话，并优先于自主执行。更改模式影响后续调用，已开始的操作请用停止按钮中断。
      </p>
      {!session && <p>请先新建或选择对话。</p>}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <h3>当前对话 · 审批模式</h3>
      <div className="autonomy-options" role="group" aria-label="审批模式">
        {(
          [
            ['strict', '逐步确认', '每次工具调用都先确认，适合陌生任务。'],
            [
              'balanced',
              '平衡模式',
              '公开查询、已授权读取和新建工作文件自动执行；代码、覆盖和终端保留审批。',
            ],
            [
              'autonomous',
              '自主执行',
              '已启用工具自动执行，包括代码、文件覆盖与终端输入。适合可信任务。',
            ],
          ] as const
        ).map(([mode, title, description]) => (
          <button
            key={mode}
            className={data?.autonomy === mode ? 'autonomy-option selected' : 'autonomy-option'}
            aria-pressed={data?.autonomy === mode}
            disabled={!data || busy}
            onClick={() => {
              setAutonomyReview(mode === 'autonomous');
              if (mode !== 'autonomous') void change('autonomy', mode, '');
            }}
          >
            <strong>
              {title}
              {data?.autonomy === mode ? ' · 当前' : ''}
            </strong>
            <span>{description}</span>
          </button>
        ))}
      </div>
      {autonomyReview && (
        <div className="permission-review" role="group" aria-label="确认自主执行">
          <h3>授权当前对话自主执行</h3>
          <p>
            这会覆盖工具的“每步确认”设置，但不覆盖禁用。Agent 可读取本机文件，并通过终端使用当前
            Windows 用户权限写文件、删除、联网、安装程序或修改系统。工作目录不是终端沙箱。
          </p>
          <p>
            授权在此对话中持续有效，重启后保留；新对话仍为平衡模式。请仅对可信任务启用，可随时切回平衡或逐步确认。已有待审批步骤不会被静默重放。
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() => {
              void change('autonomy', 'autonomous', 'AUTONOMOUS');
              setAutonomyReview(false);
            }}
          >
            确认启用自主执行
          </button>
          <button className="secondary" onClick={() => setAutonomyReview(false)}>
            取消
          </button>
        </div>
      )}
      <p>
        文件写入工具仍遵循工作目录和文件类型约束；通用终端具有本机用户权限。未知或未适配工具不会因自主执行而获得权限。
      </p>
      <h3>工具权限</h3>
      <div className="permission-tools">
        {data?.tools.map((t) => (
          <label key={t.name}>
            <span>
              {t.name}
              <small>
                {t.name === 'run_terminal'
                  ? '本机终端；持续控制需单独授权'
                  : t.risk === 'path_read'
                    ? '读取文件，需路径授权'
                    : t.risk === 'code_execute'
                      ? '运行代码，遵循对话审批模式'
                      : t.risk === 'public_read'
                        ? '公开信息查询'
                        : '遵循底层工具策略'}
              </small>
            </span>
            <select
              aria-label={`工具权限 ${t.name}`}
              value={t.mode}
              disabled={busy}
              onChange={(e) => void change('tool', t.name, e.target.value)}
            >
              {['public_read', 'path_read', 'path_write'].includes(t.risk) && (
                <option value="auto">低风险自动执行</option>
              )}
              <option value="ask">
                {t.name === 'run_terminal' ? '启用（持续控制单独授权）' : '每步确认'}
              </option>
              <option value="deny">禁用</option>
            </select>
          </label>
        ))}
      </div>
      <h3>Agent 工作目录</h3>
      <pre>{data?.workspace}</pre>
      <p>
        平衡模式在此目录内自动读取和创建文件；覆盖需要确认，自主执行可自动覆盖。联网搜索会将查询发送给公开资料提供方。
      </p>
      <h3>文件访问权限</h3>
      <p>填写本机文件或文件夹的绝对路径。文件夹授权包含其子目录，仅允许读取。</p>
      <label>
        文件或文件夹路径
        <input
          aria-label="授权路径"
          value={path}
          onChange={(e) => {
            setPath(e.target.value);
            setReview(undefined);
          }}
          placeholder="D:\\资料\\报告.csv"
        />
      </label>
      <div className="permission-actions">
        <select
          aria-label="授权范围"
          value={scope}
          onChange={(e) => {
            setScope(e.target.value);
            setReview(undefined);
          }}
        >
          <option value="once">仅一次读取</option>
          <option value="session">当前对话</option>
        </select>
        <button
          className="secondary"
          disabled={!session || busy || !path.trim()}
          onClick={() => void change('file_preview', path, scope)}
        >
          预览文件授权
        </button>
      </div>
      {review && (
        <div className="permission-review" role="group" aria-label="确认文件授权">
          <h3>确认授权范围</h3>
          <pre>{review.path}</pre>
          <p>
            {review.directory ? '此文件夹及所有子目录' : '仅此文件'} ·{' '}
            {review.scope === 'once' ? '仅一次读取' : '当前对话持续有效，直至撤销'} · 只读
          </p>
          <button
            className="primary"
            disabled={busy}
            onClick={() => void change('file_confirm', review.ticket, 'CONFIRM')}
          >
            确认文件授权
          </button>
          <button className="secondary" disabled={busy} onClick={() => setReview(undefined)}>
            取消
          </button>
        </div>
      )}
      <div className="file-grants">
        {data?.files.map((f) => (
          <article key={f.id}>
            <pre>{f.path}</pre>
            <span>
              {f.scope === 'always'
                ? '持久授权（所有会话）'
                : f.scope === 'session'
                  ? '当前对话'
                  : f.remaining
                    ? '单次，未使用'
                    : '单次，已使用'}
            </span>
            <button
              className="danger"
              disabled={busy}
              onClick={() => void change('revoke', f.id, '')}
            >
              撤销授权 #{f.id}
            </button>
          </article>
        ))}
        {data && !data.files.length && <p>暂无文件授权。也可直接在任务中审批单次读取。</p>}
      </div>
    </section>
  );
}
