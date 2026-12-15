"""Windows Edge acceptance for the teacher home and image conversation."""

import json
import re
import tempfile
from pathlib import Path
from types import SimpleNamespace

from windows_long_workflows_e2e import ROOT, close_server, start_server


class VisionProbe:
    calls = []

    async def ainvoke(self, messages):
        assert '教师个人助手' in messages[0].content and '作业反馈' in messages[1].content
        current = messages[-1].content
        assert isinstance(current, list)
        assert current[0]['text'] == '学生这样算，怎样追问能让他自己发现错误？'
        assert current[1]['type'] == 'image_url'
        assert current[1]['image_url']['url'].startswith('data:image/png;base64,')
        self.calls.append(current)
        return SimpleNamespace(
            content=json.dumps(
                {
                    'reply': '可以先问：“半块蛋糕再加一块，结果会比半块还少吗？”让学生比较 2/5 和 1/2，再用同样大小的纸条画出六等份。',
                    'title': '图片附件分析',
                },
                ensure_ascii=False,
            )
        )


def main():
    from playwright.sync_api import expect, sync_playwright

    with tempfile.TemporaryDirectory(prefix='educlaw-general-') as folder, sync_playwright() as p:
        work = Path(folder)
        image = work / '分数加法.png'
        server, thread = start_server(work)
        server.workspace.model_factory = VisionProbe
        browser = p.chromium.launch(channel='msedge', headless=True)
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            page.goto(server.origin + '/#token=' + server.token)
            page.get_by_role('button', name='＋ 新建对话', exact=True).click()
            expect(page.get_by_text('老师，今天想准备什么？', exact=True)).to_be_visible()
            expect(page.get_by_text('讲评作业图片', exact=True)).to_be_visible()
            page.screenshot(path=str(ROOT / 'docs' / 'images' / 'chat.png'), animations='disabled')

            for label, filename, expected in [
                ('专家配置', 'experts.png', '备课与出题'),
                ('工具 · 自动', 'tools.png', 'public_search'),
                ('▣ 工具与文件权限', 'permissions.png', '平衡模式'),
            ]:
                page.get_by_role('button', name=label, exact=True).click()
                dialog = page.get_by_role('dialog')
                expect(dialog).to_contain_text(expected)
                expect(dialog).not_to_contain_text('get_weather')
                page.screenshot(
                    path=str(ROOT / 'docs' / 'images' / filename), animations='disabled'
                )
                page.get_by_label('关闭管理面板').click()
            sample = browser.new_page(viewport={'width': 520, 'height': 160})
            sample.set_content(
                '<main style="font:32px sans-serif;padding:36px">1/2 + 1/3 = 2/5</main>'
            )
            sample.screenshot(path=str(image))
            sample.close()
            page.get_by_text('设计一节课', exact=True).click()
            expect(page.get_by_label('任务输入', exact=True)).to_have_value(
                re.compile('.*五年级.*')
            )
            page.get_by_label('本次对话专家模式', exact=True).select_option('assignment-review')
            page.locator('input[type=file]').set_input_files(str(image))
            expect(page.get_by_label('待发送图片').get_by_role('img')).to_be_visible()
            page.get_by_label('任务输入', exact=True).fill(
                '学生这样算，怎样追问能让他自己发现错误？'
            )
            page.get_by_role('button', name='发送消息 ↑', exact=True).click()
            expect(
                page.get_by_text(
                    '可以先问：“半块蛋糕再加一块，结果会比半块还少吗？”让学生比较 2/5 和 1/2，再用同样大小的纸条画出六等份。',
                    exact=True,
                )
            ).to_be_visible(timeout=15000)
            expect(page.locator('.chat-user img')).to_have_count(1)
            page.reload()
            expect(
                page.get_by_text(
                    '可以先问：“半块蛋糕再加一块，结果会比半块还少吗？”让学生比较 2/5 和 1/2，再用同样大小的纸条画出六等份。',
                    exact=True,
                )
            ).to_be_visible(timeout=15000)
            expect(page.locator('.chat-user img')).to_have_count(1)
            page.screenshot(
                path=str(ROOT / 'docs' / 'images' / 'image-chat.png'), animations='disabled'
            )
            page.set_viewport_size({'width': 390, 'height': 844})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert len(VisionProbe.calls) == 1
            assert not errors, errors
        finally:
            browser.close()
            close_server(server, thread)
    report = {
        'browser': 'Microsoft Edge',
        'teacher_home': True,
        'image_upload': True,
        'vision_message': True,
        'persisted_after_reload': True,
        'mobile_overflow': False,
    }
    (ROOT / 'logs' / 'general_agent_e2e_report.json').write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8'
    )
    print(json.dumps(report, ensure_ascii=False))


if __name__ == '__main__':
    main()
