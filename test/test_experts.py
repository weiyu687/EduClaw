import asyncio
import json
from types import SimpleNamespace
import pytest
from core.state.conversation import Conversation
from core.state.experts import Experts, FIELDS, templates, cli, planning_context
from core.state.library import Library


def setup(tmp_path):
    c = Conversation(tmp_path / 'educlaw_state.sqlite3')
    c.state.ensure_session('a')
    c.state.ensure_session('b')
    experts = Experts(tmp_path)
    profile = {
        k: v
        for k, v in next(p for p in templates() if p['id'] == 'research').items()
        if k in FIELDS
    }
    profile['id'] = 'custom-research'
    return c, experts, profile


def test_all_templates_validate_and_no_permission_grant(tmp_path):
    _, experts, _ = setup(tmp_path)
    for profile in templates():
        experts.use('a', profile['id'])
        assert experts.active('a')['id'] == profile['id']
    assert not (tmp_path / 'educlaw_permissions.sqlite3').exists()
    assert experts.active('b') is None


def test_domain_mount_overlay_snapshot_and_removal(tmp_path):
    _, experts, profile = setup(tmp_path)
    lib = Library(tmp_path)
    domain = lib.add('a', 'domain.txt', b'ORBIT domain budget 8537')['id']
    personal = lib.add('a', 'personal.txt', b'PRIVATE workflow 42')['id']
    lib.mount('a', domain, False)
    profile['documents'] = [domain]
    experts.save('a', profile)
    experts.use('a', profile['id'])
    assert lib.search('a', 'ORBIT')[0]['document'] == domain
    assert not lib.search('b', 'ORBIT')
    assert next(d for d in lib.list('a') if d['id'] == domain)['expert_mounted']
    profile['prompt'] = '新版本工作指导'
    experts.save('a', profile)
    assert experts.active('a')['version'] == 1
    assert Experts(tmp_path).active('a')['version'] == 1
    experts.use('a', profile['id'])
    assert experts.active('a')['version'] == 2
    experts.remove('a', profile['id'])
    assert experts.active('a')['version'] == 2
    experts.off('a')
    assert not any(r['document'] == domain for r in lib.search('a', 'ORBIT'))
    assert lib.search('a', 'PRIVATE')[0]['document'] == personal


def test_profile_validation_and_missing_documents(tmp_path):
    _, experts, profile = setup(tmp_path)
    for key, value in [
        ('tools', ['untrusted_shell']),
        ('documents', ['missing']),
        ('skills', ['../secret']),
        ('id', '../escape'),
    ]:
        with pytest.raises(ValueError):
            experts.save('a', {**profile, key: value})
    with pytest.raises(ValueError):
        experts.save('a', {**profile, 'autonomy': 'autonomous'})
    with pytest.raises(PermissionError):
        experts.save('missing', profile)
    with pytest.raises(ValueError):
        experts.save(
            'a',
            {
                k: v
                for k, v in next(p for p in templates() if p['id'] == 'research').items()
                if k in FIELDS
            },
        )


def test_chat_receives_domain_guidance_and_preserves_source(tmp_path):
    c, experts, profile = setup(tmp_path)
    profile.update(prompt='回答必须有“证据核查”小节。', workflow='先检查假设，再回答。')
    experts.save('a', profile)
    experts.use('a', profile['id'])

    class Model:
        async def ainvoke(self, messages):
            text = ''.join(str(m.content) for m in messages)
            assert '证据核查' in text and '先检查假设' in text
            return SimpleNamespace(content=json.dumps({'reply': '证据核查：资料不足。'}))

    asyncio.run(c.reply('a', '说明研究流程', Model()))
    assert c.history('a')[-1]['context_info']['expert'] == {'id': profile['id'], 'version': 1}


def test_each_chat_turn_can_choose_its_own_expert(tmp_path):
    c, experts, _ = setup(tmp_path)

    class Model:
        async def ainvoke(self, messages):
            return SimpleNamespace(content='{"reply":"ok"}')

    rid, _ = c.begin('a', '请检查这段代码', 'm' * 32, expert_id='software')
    asyncio.run(c.complete('a', rid, Model()))
    row = c.history('a')[-1]
    assert row['context_info']['expert'] == {'id': 'software', 'version': 1}
    assert row['expert_snapshot']['id'] == 'software'
    rid, _ = c.begin('a', '普通问题', 'n' * 32, expert_id=None)
    asyncio.run(c.complete('a', rid, Model()))
    assert c.history('a')[-1]['context_info']['expert'] is None


def test_expert_recommendation_is_local_and_conservative(tmp_path):
    _, experts, _ = setup(tmp_path)
    assert experts.recommend('修复 TypeScript bug 并运行测试')['id'] == 'software'
    assert experts.recommend('分析 CSV 数据并生成指标')['id'] == 'data'
    assert experts.recommend('你好，今天天气不错') is None


def test_cli_import_and_task_tool_scope(tmp_path):
    _, experts, profile = setup(tmp_path)
    profile['tools'] = ['extract_text']
    path = tmp_path / 'domain.json'
    path.write_text(json.dumps(profile), encoding='utf-8')
    cli(tmp_path, 'a', '/expert import ' + str(path))
    cli(tmp_path, 'a', '/expert use ' + profile['id'])
    context = planning_context(tmp_path, 'a', '研究材料')
    assert (
        context['allowed_tools'] == ['extract_text']
        and profile['prompt'] in context['skill_guidance']
    )
    assert json.loads(cli(tmp_path, 'a', '/expert show'))['id'] == profile['id']
    cli(tmp_path, 'a', '/expert off')
    assert planning_context(tmp_path, 'a', '研究材料') == {}


def test_lexical_fallback_is_explicit(monkeypatch):
    from core.state.retrieval import rank
    from core.state.semantic import status

    monkeypatch.setenv('EDUCLAW_RETRIEVAL_MODE', 'lexical')
    result = rank('预算', [{'id': 'a', 'text': '预算为8500'}])
    assert result[0]['retrieval'] == 'bm25-fallback' and status()['engine'] == 'bm25-fallback'


def test_semantic_fusion_and_duplicate_diversity(monkeypatch):
    import core.state.semantic as semantic
    from core.state.retrieval import rank

    monkeypatch.setattr(semantic, 'similarities', lambda query, rows: [0.7, 0.69, 0.5])
    rows = [
        {'id': 'a', 'text': '验收截止日期为星期五下午三点。'},
        {'id': 'b', 'text': '验收截止日期为星期五下午三点。'},
        {'id': 'c', 'text': '交付之后安排复盘。'},
    ]
    matches = rank('本周何时完成', rows, 3)
    assert [r['id'] for r in matches] == ['a']


def test_large_domain_and_escaped_history_respect_hard_budget(tmp_path, monkeypatch):
    c, experts, profile = setup(tmp_path)
    monkeypatch.setenv('EDUCLAW_RETRIEVAL_MODE', 'lexical')
    profile.update(prompt='\\' * 3000, workflow='\\' * 2000)
    experts.save('a', profile)
    experts.use('a', profile['id'])
    for _ in range(15):
        rid, _ = c.begin('a', '\\' * 3000)
        with c.state._connection() as db:
            db.execute(
                "UPDATE chat_turns SET status='completed',answer=? WHERE id=?", ('\\' * 5000, rid)
            )

    class Model:
        async def ainvoke(self, messages):
            assert sum(len(str(m.content)) for m in messages) <= 32000
            assert messages[-1].content == '请继续核查'
            return SimpleNamespace(content='{"reply":"已核查"}')

    asyncio.run(c.reply('a', '请继续核查', Model()))
    assert c.history('a')[-1]['context_info']['input_chars'] <= 32000


def test_expert_status_tracks_update_missing_resource_and_deleted_template(tmp_path):
    _, experts, profile = setup(tmp_path)
    doc = experts.library.add('a', 'note.txt', b'project data')['id']
    profile['documents'] = [doc]
    experts.save('a', profile)
    experts.use('a', profile['id'])
    assert experts.status('b')['active'] is None
    profile['prompt'] = 'Updated requirements'
    experts.save('a', profile)
    status = experts.status('a')
    assert (
        status['update_available']
        and status['active']['version'] == 1
        and status['latest_version'] == 2
    )
    experts.library.remove('a', doc)
    assert experts.status('a')['missing']['documents'] == [doc]
    experts.remove('a', profile['id'])
    assert experts.status('a')['profile_removed']
    assert json.loads(cli(tmp_path, 'a', '/expert status'))['active']['version'] == 1
    experts.off('a')
    assert experts.status('a')['active'] is None
    with pytest.raises(PermissionError):
        experts.status('missing')


@pytest.mark.parametrize(
    ('request_text', 'identifier'),
    [
        ('为五年级设计一份教案', 'lesson-design'),
        ('批改这份作业并设计订正问题', 'assignment-review'),
        ('分析成绩表和出勤记录', 'data'),
        ('起草家长通知', 'learning'),
        ('整理教研论文和证据', 'research'),
    ],
)
def test_teaching_recommendations_do_not_activate(tmp_path, request_text, identifier):
    _, experts, _ = setup(tmp_path)
    assert experts.recommend(request_text, 'a')['id'] == identifier
    assert experts.active('a') is None
    if identifier in ('learning', 'assignment-review', 'data'):
        assert not {'news_search', 'web_fetch', 'public_search', 'run_terminal'} & set(
            experts.select('a', identifier)['tools']
        )


def test_existing_custom_profile_survives_new_preset(tmp_path):
    _, experts, profile = setup(tmp_path)
    profile.update(id='lesson-design', name='我的预设', builtin=False, version=1)
    with experts.db() as db:
        db.execute('INSERT INTO profiles VALUES(?,?)', (profile['id'], json.dumps(profile)))
    assert experts.select('a', 'lesson-design')['name'] == '我的预设'
    assert experts.save('a', {k: profile[k] for k in FIELDS})['version'] == 2
    experts.remove('a', 'lesson-design')
    assert experts.select('a', 'lesson-design')['builtin']


def test_teacher_skills_follow_goal(tmp_path, monkeypatch):
    from core.security.workspace_policy import select_capabilities
    from core.skills import registry_for

    monkeypatch.setattr('core.gui.permissions.denied', lambda name: False)
    capabilities = select_capabilities('备课并批改错题', registry_for(tmp_path), [])
    assert {'lesson-design', 'homework-grader'} <= set(capabilities['skills'])
    assert 'get_weather' not in capabilities['tools']
