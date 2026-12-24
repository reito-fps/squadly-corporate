"""コーポレートサイトの共通部分を組み立てる。

使い方（リポジトリの一番上で）:
    python tools/layout.py

- tools/src/*.html … ページの中身だけを書いたもの。先頭のコメントで題名などを決める:
      <!-- title: 採用情報 -->
      <!-- desc: 説明文 -->
      <!-- nav: careers -->            （ヘッダーで今いる場所として光らせる項目）
  これに <head>・ヘッダー・フッターをつけて、一番上の <名前>.html に書き出す。
- それ以外の一番上の *.html … ヘッダーとフッターだけを、今の形に入れ替える（中身はさわらない）。
何度動かしても同じ結果になる。
"""
from __future__ import annotations

import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "src"
SITE = "https://www.squadly.jp"
NAME = "スクワッドリー運営事務局"
# CSS・JS を直したら上げる（古いファイルがブラウザに残らないように）
VER = "20261224"

SERVICES = [
    ("squadly", "🎮", "Squadly", "学生のためのゲーム仲間探し"),
    ("sns", "💬", "Squadly SNS", "学生だけのタイムライン"),
    ("video", "▶️", "Squadly Video", "動画とライブ配信"),
    ("studio", "🎙️", "Squadly Studio", "クリエイターの高音質コラボ通話"),
    ("consult", "🤝", "Squadly 相談窓口", "子どもと先生の無料チャット相談"),
    ("schools", "🏫", "学校・部活の方へ", "部活パックと講習会"),
    ("shokudo", "🍚", "子ども食堂", "ひとりでも来られる食堂（準備中）"),
    ("popup", "🛍️", "ポップアップストア", "グッズと期間限定のお店（準備中）"),
]

# 名前 → ヘッダーで光らせる項目
NAV_OF = {
    "index": "home", "services": "services", "squadly": "services", "sns": "services", "video": "services",
    "studio": "services", "consult": "services", "schools": "services", "shokudo": "services", "popup": "services", "safety": "safety",
    "about": "about", "leader": "about", "careers": "careers", "news": "news", "events": "news",
    "contact": "contact", "questions": "contact",
}


def header(cur: str) -> str:
    def a(href: str, key: str, label: str, cls: str = "") -> str:
        c = f' class="{cls}"' if cls else ""
        here = ' aria-current="page"' if key == cur else ""
        return f'<a href="{href}"{c}{here}>{label}</a>'

    mega = "".join(
        f'<a href="/{k}"><span class="ico" aria-hidden="true">{i}</span><b>{t}</b><small>{d}</small></a>'
        for k, i, t, d in SERVICES
    )
    mega += '<a href="/services"><span class="ico" aria-hidden="true">✦</span><b>サービス一覧</b><small>すべてのサービスと、これからの計画</small></a>'
    svc_here = ' aria-current="page"' if cur == "services" else ""
    return (
        '<header class="site-header"><div class="wrap">'
        f'<a class="brand" href="/"><span class="brand-mark" aria-hidden="true"></span>{NAME}</a>'
        '<button class="burger" type="button" aria-label="メニュー" aria-expanded="false" aria-controls="site-nav"><span></span></button>'
        '<nav class="nav" id="site-nav" aria-label="サイトのメニュー">'
        f'<div class="has-menu"><button class="menu-btn" type="button" aria-expanded="false"{svc_here}>サービス</button><div class="mega">{mega}</div></div>'
        + a("/safety", "safety", "安全への取り組み")
        + a("/about", "about", "会社情報")
        + a("/careers", "careers", "採用")
        + a("/news", "news", "お知らせ")
        + a("/contact", "contact", "お問い合わせ", "nav-cta")
        + "</nav></div></header>"
    )


FOOTER = (
    '<footer class="site-footer"><div class="wrap">'
    f'<div><a class="brand" href="/"><span class="brand-mark" aria-hidden="true"></span>{NAME}</a>'
    "<p>学生が、安心してつながれる場所をつくる。<br>13歳以上の学生のためのサービスと、子ども・学校のための相談窓口を運営しています。</p></div>"
    '<div><h4>サービス</h4><nav aria-label="サービス">'
    + "".join(f'<a href="/{k}">{t}</a>' for k, _, t, _ in SERVICES)
    + '<a href="/services">サービス一覧</a></nav></div>'
    '<div><h4>会社</h4><nav aria-label="会社">'
    '<a href="/about">会社情報</a><a href="/leader">運営責任者</a><a href="/safety">安全への取り組み</a>'
    '<a href="/careers">採用情報</a><a href="/news">お知らせ</a><a href="/events">イベント</a></nav></div>'
    '<div><h4>サポート</h4><nav aria-label="サポート">'
    '<a href="/contact">お問い合わせ</a><a href="/questions">質問箱</a><a href="/collab">コラボのご依頼</a>'
    '<a href="/sponsor">スポンサー</a><a href="/streaming-guidelines">配信ガイドライン</a>'
    '<a href="/privacy">プライバシーポリシー</a><a href="/terms">サイトのご利用について</a></nav></div>'
    f'<div class="copy"><span>© 2026–2027 {NAME}</span><span>つらいとき: 24時間子供SOSダイヤル 0120-0-78310</span></div>'
    "</div></footer>"
)

SCRIPT = f'<script src="/assets/motion.js?v={VER}" defer></script>'


def head(name: str, title: str, desc: str, extra: str) -> str:
    full = NAME if name == "index" else f"{title} — {NAME}"
    path = "/" if name == "index" else f"/{name}"
    return f"""<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{full}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#1e2a4a">
<link rel="canonical" href="{SITE}{path}">
<meta property="og:title" content="{full}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITE}{path}">
<meta property="og:site_name" content="{NAME}">
<meta property="og:locale" content="ja_JP">
<meta property="og:image" content="{SITE}/assets/ogp.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/icons/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/site.css?v={VER}">
{extra}</head>
"""


def meta(src: str, key: str) -> str:
    m = re.search(rf"<!--\s*{key}:\s*(.*?)\s*-->", src)
    return m.group(1) if m else ""


def build_src() -> list[str]:
    built = []
    for f in sorted(SRC.glob("*.html")):
        src = f.read_text(encoding="utf-8")
        name = f.stem
        title, desc = meta(src, "title"), meta(src, "desc")
        extra = meta(src, "head")
        cur = meta(src, "nav") or NAV_OF.get(name, "")
        main = re.sub(r"<!--\s*(title|desc|nav|head):.*?-->\s*", "", src).strip()
        html = (
            head(name, title, desc, (extra + "\n") if extra else "")
            + '<body>\n<a class="skip" href="#main">本文へ移動</a>\n'
            + header(cur) + "\n<main id=\"main\">\n" + main + "\n</main>\n" + FOOTER + "\n" + SCRIPT + "\n</body>\n</html>\n"
        )
        (ROOT / f"{name}.html").write_text(html, encoding="utf-8", newline="\n")
        built.append(name)
    return built


def refresh(skip: set[str]) -> list[str]:
    done = []
    for f in sorted(ROOT.glob("*.html")):
        if f.stem in skip:
            continue
        s = f.read_text(encoding="utf-8")
        cur = NAV_OF.get(f.stem, "")
        s2 = re.sub(r'<header class="site-header">.*?</header>', lambda _: header(cur), s, count=1, flags=re.S)
        s2 = re.sub(r'<footer class="site-footer">.*?</footer>', lambda _: FOOTER, s2, count=1, flags=re.S)
        s2 = s2.replace('href="assets/site.css"', 'href="/assets/site.css"')
        if SCRIPT not in s2:
            s2 = s2.replace("</body>", SCRIPT + "\n</body>", 1)
        if s2 != s:
            f.write_text(s2, encoding="utf-8", newline="\n")
            done.append(f.stem)
    return done


if __name__ == "__main__":
    b = build_src()
    r = refresh(set(b))
    print("built:", ", ".join(b))
    print("refreshed:", ", ".join(r))
