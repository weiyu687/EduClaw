import { useState } from 'react';
import { request } from './api';
export function SessionActions({
  token,
  session,
  title,
  onChange,
  onDeleted,
}: {
  token: string;
  session: string;
  title: string;
  onChange: () => void;
  onDeleted: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{ ticket: string; message: string }>();
  async function change(action: string, value: string) {
    setBusy(true);
    setError('');
    try {
      const r = await request<{ ticket: string; message: string }>(token, '/api/session/change', {
        session,
        action,
        value,
      });
      if (action === 'delete_preview') setPreview(r);
      else {
        setEditing(false);
        setPreview(undefined);
        action === 'delete_confirm' ? onDeleted() : onChange();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作失败');
      setPreview(undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="session-actions" key={session}>
      {session && (
        <>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => {
              setName(title);
              setEditing(!editing);
            }}
          >
            重命名
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => void change('delete_preview', '')}
          >
            删除对话
          </button>
          {editing && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void change('rename', name);
              }}
            >
              <input
                aria-label="对话名称"
                value={name}
                maxLength={80}
                onChange={(e) => setName(e.target.value)}
              />
              <button className="primary" disabled={busy || !name.trim()}>
                保存名称
              </button>
            </form>
          )}
          {preview && (
            <div className="delete-review" role="group" aria-label="删除对话确认">
              <p>{preview.message}</p>
              <button
                className="danger"
                disabled={busy}
                onClick={() => void change('delete_confirm', preview.ticket)}
              >
                确认删除对话
              </button>
              <button className="secondary" disabled={busy} onClick={() => setPreview(undefined)}>
                取消
              </button>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </div>
  );
}
