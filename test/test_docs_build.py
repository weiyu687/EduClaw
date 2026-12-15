"""Exercise both publication formats without writing to a real checkout."""

import json
import re

import pytest

from scripts.build_docs import ROOT, PAGES, build, filename

pytestmark = pytest.mark.integration


def test_published_navigation_assets_and_search(tmp_path):
    site, wiki = tmp_path / "site", tmp_path / "wiki"
    build(site, wiki)
    index = json.loads((site / "search-index.json").read_text(encoding="utf8"))
    assert [entry["url"] for entry in index] == [filename(name) for name, _ in PAGES]
    logo = (ROOT / "assets/logo.png").read_bytes()
    for target in (site, wiki):
        assert (target / "assets/logo.png").read_bytes() == logo
    assert "assets/logo.png" in (wiki / "Home.md").read_text(encoding="utf8")
    for name, _ in PAGES:
        html = (site / filename(name)).read_text(encoding="utf8")
        assert "codex/roadmap-development" not in html
        assert 'src="assets/logo.png"' in html
        assert html.count("<h1") == 1, name
        for target in re.findall(r'(?:href|src)="([^"]+)"', html):
            if target.startswith(("https:", "http:", "mailto:")):
                continue
            if target.startswith("#"):
                assert f'id="{target[1:]}"' in html, (name, target)
            else:
                assert (site / target).is_file(), (name, target)
        source = (wiki / f"{name}.md").read_text(encoding="utf8")
        assert "](../images/" not in source
        for page, _ in PAGES:
            assert f"]({page}.md)" not in source
    assert "](Getting-Started)" in (wiki / "Home.md").read_text(encoding="utf8")
    assert "strict|balanced|autonomous" in (site / "Commands.html").read_text(encoding="utf8")
