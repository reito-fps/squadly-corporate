"""コーポレートサイトの共通部分を組み立てる（日本語と英語）。

使い方（リポジトリの一番上で）:
    python tools/layout.py

- tools/src/*.html    … 日本語のページの中身。一番上の <名前>.html に書き出す
- tools/src/en/*.html … 英語のページの中身。en/<名前>.html に書き出す
  先頭のコメントで題名などを決める:
      <!-- title: 採用情報 -->
      <!-- desc: 説明文 -->
      <!-- nav: company -->           （ヘッダーで今いる場所として光らせるメニュー）
      <!-- head: <link ...> -->       （このページだけの <head> の追加）
- それ以外の一番上の *.html … ヘッダーとフッターだけを、今の形に入れ替える（中身はさわらない）
- 同じ名前の日本語と英語のページがあると、ヘッダーの「EN / 日本語」でたがいに行き来でき、hreflang もつく
何度動かしても同じ結果になる。
"""
from __future__ import annotations

import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "src"
SRC_EN = SRC / "en"
SITE = "https://www.squadly.jp"
NAME = {"ja": "スクワッドリー運営事務局", "en": "Squadly Office"}
# CSS・JS を直したら上げる（古いファイルがブラウザに残らないように）
VER = "20261227b"

# メニュー: (キー, 見出し, [(パス, 絵, 名前, 説明)])
MENUS = {
    "ja": [
        ("services", "サービス", [
            ("/squadly", "🎮", "Squadly", "学生のためのゲーム仲間探し"),
            ("/sns", "💬", "Squadly SNS", "学生だけのタイムライン"),
            ("/video", "▶️", "Squadly Video", "動画とライブ配信"),
            ("/studio", "🎙️", "Squadly Studio", "高音質コラボ通話アプリ"),
            ("/consult", "🤝", "Squadly 相談窓口", "子どもと先生の無料チャット相談"),
            ("/popup", "🛍️", "ポップアップストア", "グッズと期間限定のお店"),
            ("/services", "✦", "サービス一覧", "すべてのサービスを比べる"),
        ]),
        ("you", "あなたへ", [
            ("/students", "🧑‍🎓", "学生のみなさんへ", "できること・安全の決まり"),
            ("/parents", "👪", "保護者の方へ", "しくみと見守り・よくある心配"),
            ("/schools", "🏫", "学校・先生の方へ", "部活パック・講習会"),
            ("/creators", "🎨", "クリエイター・事務所の方へ", "Studio・Video・コラボ"),
            ("/partners", "🤝", "パートナー", "サーバー・コミュニティ・配信者"),
        ]),
        ("trust", "安全", [
            ("/safety", "🛡️", "安全への取り組み", "しくみと判断の流れ・体験"),
            ("/guidelines", "📘", "ガイドライン", "コミュニティ・子どもの安全・配信など"),
            ("/transparency", "📊", "透明性レポート", "通報と対応の数を公開"),
            ("/policies", "📜", "規約・方針", "ガイドラインと決まりのまとめ"),
        ]),
        ("company", "会社", [
            ("/about", "🏢", "会社情報", "ミッション・あゆみ"),
            ("/leader", "✍️", "運営責任者", "代表からのメッセージ"),
            ("/roadmap", "🗺️", "ロードマップ", "これからの予定"),
            ("/newsroom", "📰", "ニュースルーム", "お知らせ・取材・ロゴ"),
            ("/careers", "🤝", "採用", "いっしょに作る仲間"),
        ]),
    ],
    "en": [
        ("services", "Services", [
            ("/en/services", "✦", "All services", "Squadly, SNS, Video, Studio and more"),
        ]),
        ("trust", "Safety", [
            ("/en/safety", "🛡️", "Trust & Safety", "How we protect young users"),
            ("/en/transparency", "📊", "Transparency", "Reports and actions"),
        ]),
        ("company", "Company", [
            ("/en/about", "🏢", "About us", "Mission and company info"),
            ("/en/roadmap", "🗺️", "Roadmap", "What comes next"),
        ]),
    ],
}

# メニューの英語の見出し（日本語は小さく下に出す）
EN_LABEL = {"services": "Service", "you": "For you", "trust": "Safety", "company": "Company"}

# 名前 → ヘッダーで光らせるメニュー（ソースの <!-- nav: --> が優先）
NAV_OF = {
    "index": "home", "services": "services", "squadly": "services", "sns": "services", "video": "services",
    "studio": "services", "consult": "services", "popup": "services",
    "students": "you", "parents": "you", "schools": "you", "creators": "you", "collab": "you", "sponsor": "you",
    "safety": "trust", "transparency": "trust", "guidelines": "trust", "community-guidelines": "trust", "child-safety": "trust",
    "enforcement": "trust", "creator-guidelines": "trust", "event-code": "trust", "law-enforcement": "trust", "brand-guidelines": "trust", "policies": "trust", "privacy": "trust", "terms": "trust", "streaming-guidelines": "trust",
    "about": "company", "leader": "company", "roadmap": "company", "newsroom": "company", "careers": "company",
    "news": "company", "events": "company",
    "contact": "contact", "questions": "contact",
}

T = {
    "ja": {"menu": "メニュー", "nav": "サイトのメニュー", "contact": "お問い合わせ", "theme": "明るさを切り替える", "size": "文字の大きさを切り替える",
           "lang": "EN", "lang_label": "English", "skip": "本文へ移動"},
    "en": {"menu": "Menu", "nav": "Site menu", "contact": "Contact", "theme": "Switch light / dark", "size": "Change text size",
           "lang": "日本語", "lang_label": "日本語", "skip": "Skip to content"},
}


def url_of(lang: str, name: str) -> str:
    if lang == "ja":
        return "/" if name == "index" else f"/{name}"
    return "/en/" if name == "index" else f"/en/{name}"


def header(cur: str, lang: str, alt: str) -> str:
    t = T[lang]
    home = url_of(lang, "index")
    parts = []
    for key, label, items in MENUS[lang]:
        here = ' aria-current="page"' if key == cur else ""
        links = "".join(
            f'<a href="{p}"><span class="ico" aria-hidden="true">{i}</span><b>{n}</b><small>{d}</small></a>' for p, i, n, d in items
        )
        en = EN_LABEL.get(key, label) if lang == "ja" else label
        sub = f"<small>{label}</small>" if lang == "ja" else ""
        parts.append(f'<div class="has-menu"><button class="menu-btn" type="button" aria-expanded="false"{here}>{en}{sub}</button><div class="mega">{links}</div></div>')
    contact = "/contact" if lang == "ja" else "/en/about#contact"
    t = dict(t, contact="CONTACT" if lang == "ja" else t["contact"])
    here_c = ' aria-current="page"' if cur == "contact" else ""
    tools = (
        '<div class="tools">'
        f'<button class="tool" type="button" data-theme-toggle aria-label="{t["theme"]}" title="{t["theme"]}"><span class="sun">☀</span><span class="moon">☾</span></button>'
        f'<button class="tool" type="button" data-size-toggle aria-label="{t["size"]}" title="{t["size"]}">A<small>A</small></button>'
        f'<a class="tool lang" href="{alt}" hreflang="{"en" if lang == "ja" else "ja"}" lang="{"en" if lang == "ja" else "ja"}" aria-label="{t["lang_label"]}">{t["lang"]}</a>'
        "</div>"
    )
    return (
        '<header class="site-header"><div class="wrap">'
        f'<a class="brand" href="{home}"><span class="brand-mark" aria-hidden="true"></span>{NAME[lang]}</a>'
        f'<button class="burger" type="button" aria-label="{t["menu"]}" aria-expanded="false" aria-controls="site-nav"><span></span></button>'
        f'<nav class="nav" id="site-nav" aria-label="{t["nav"]}">'
        + "".join(parts)
        + f'<a href="{contact}" class="nav-cta"{here_c}>{t["contact"]}</a>'
        + tools
        + "</nav></div></header>"
    )


def footer(lang: str) -> str:
    if lang == "en":
        return (
            '<footer class="site-footer"><div class="wrap">'
            f'<div><a class="brand" href="/en/"><span class="brand-mark" aria-hidden="true"></span>{NAME["en"]}</a>'
            "<p>Building safe places for students to connect online. We run services for students aged 13+ and a free chat counseling service for children and teachers in Japan.</p></div>"
            '<div><h4>Services</h4><nav aria-label="Services"><a href="/en/services">All services</a><a href="/squadly" lang="ja">Squadly (日本語)</a><a href="/studio" lang="ja">Squadly Studio (日本語)</a></nav></div>'
            '<div><h4>Company</h4><nav aria-label="Company"><a href="/en/about">About us</a><a href="/en/roadmap">Roadmap</a><a href="/en/safety">Trust &amp; Safety</a><a href="/en/transparency">Transparency</a></nav></div>'
            '<div><h4>Japanese site</h4><nav aria-label="Japanese site"><a href="/" lang="ja">日本語のトップ</a><a href="/contact" lang="ja">お問い合わせ</a><a href="/privacy" lang="ja">プライバシーポリシー</a></nav></div>'
            f'<div class="copy"><span>© 2026–2027 {NAME["en"]}</span><span>The Japanese version of this site is authoritative.</span></div>'
            "</div></footer>"
        )
    col = lambda title, links: f'<div><h4>{title}</h4><nav aria-label="{title}">' + "".join(f'<a href="{h}">{n}</a>' for h, n in links) + "</nav></div>"
    return (
        '<footer class="site-footer"><div class="wrap">'
        f'<div><a class="brand" href="/"><span class="brand-mark" aria-hidden="true"></span>{NAME["ja"]}</a>'
        "<p>学生が、安心してつながれる場所をつくる。<br>13歳以上の学生のためのサービスと、子ども・学校のための相談窓口を運営しています。</p></div>"
        + col("サービス", [(p, n) for p, _, n, _ in MENUS["ja"][0][2]])
        + col("あなたへ・安全", [(p, n) for p, _, n, _ in MENUS["ja"][1][2] + MENUS["ja"][2][2]])
        + col("会社・サポート", [(p, n) for p, _, n, _ in MENUS["ja"][3][2]] + [("/news", "お知らせ"), ("/events", "イベント"), ("/contact", "お問い合わせ"), ("/questions", "質問箱"), ("/privacy", "プライバシーポリシー"), ("/terms", "サイトのご利用について")])
        + f'<div class="copy"><span>© 2026–2027 {NAME["ja"]}</span><span><a href="/en/" lang="en">English</a>　つらいとき: 24時間子供SOSダイヤル 0120-0-78310</span></div>'
        "</div></footer>"
    )


SCRIPT = f'<script src="/assets/motion.js?v={VER}" defer></script>'
# 色と文字の大きさは、描く前に決める（明るい画面が一瞬出ないように）
EARLY = (
    "<script>(function(){var d=document.documentElement;try{var t=localStorage.getItem('theme'),s=localStorage.getItem('fs');"
    "d.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');if(s)d.dataset.fs=s;}catch(e){d.dataset.theme='light';}})();</script>"
)


def head(lang: str, name: str, title: str, desc: str, extra: str, has_alt: bool) -> str:
    full = NAME[lang] if name == "index" else f"{title} — {NAME[lang]}"
    path = url_of(lang, name)
    other = "en" if lang == "ja" else "ja"
    alts = ""
    if has_alt:
        alts = (f'<link rel="alternate" hreflang="{lang}" href="{SITE}{path}">\n'
                f'<link rel="alternate" hreflang="{other}" href="{SITE}{url_of(other, name)}">\n')
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{full}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#1e2a4a">
<meta name="color-scheme" content="light dark">
{EARLY}
<link rel="canonical" href="{SITE}{path}">
{alts}<meta property="og:title" content="{full}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITE}{path}">
<meta property="og:site_name" content="{NAME[lang]}">
<meta property="og:locale" content="{"ja_JP" if lang == "ja" else "en_US"}">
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


def names(d: pathlib.Path) -> set[str]:
    return {f.stem for f in d.glob("*.html")} if d.exists() else set()


def build(lang: str, src_dir: pathlib.Path, out_dir: pathlib.Path) -> list[str]:
    other_names = names(SRC_EN) if lang == "ja" else (names(SRC) | {f.stem for f in ROOT.glob("*.html")})
    built = []
    out_dir.mkdir(exist_ok=True)
    for f in sorted(src_dir.glob("*.html")):
        src = f.read_text(encoding="utf-8")
        name = f.stem
        title, desc, extra = meta(src, "title"), meta(src, "desc"), meta(src, "head")
        cur = meta(src, "nav") or NAV_OF.get(name, "")
        has_alt = name in other_names
        other = "en" if lang == "ja" else "ja"
        alt = url_of(other, name if has_alt else "index")
        main = re.sub(r"<!--\s*(title|desc|nav|head):.*?-->\s*", "", src).strip()
        html = (
            head(lang, name, title, desc, (extra + "\n") if extra else "", has_alt)
            + f'<body>\n<a class="skip" href="#main">{T[lang]["skip"]}</a>\n'
            + header(cur, lang, alt) + '\n<main id="main">\n' + main + "\n</main>\n" + footer(lang) + "\n" + SCRIPT + "\n</body>\n</html>\n"
        )
        (out_dir / f"{name}.html").write_text(html, encoding="utf-8", newline="\n")
        built.append(name)
    return built


def refresh(skip: set[str]) -> list[str]:
    """tools/src にない日本語のページ: ヘッダー・フッター・読み込みだけ入れ替える"""
    en = names(SRC_EN)
    done = []
    for f in sorted(ROOT.glob("*.html")):
        if f.stem in skip:
            continue
        s = f.read_text(encoding="utf-8")
        alt = url_of("en", f.stem if f.stem in en else "index")
        s2 = re.sub(r'<header class="site-header">.*?</header>', lambda _: header(NAV_OF.get(f.stem, ""), "ja", alt), s, count=1, flags=re.S)
        s2 = re.sub(r'<footer class="site-footer">.*?</footer>', lambda _: footer("ja"), s2, count=1, flags=re.S)
        s2 = re.sub(r'href="/?assets/site\.css(\?v=\w+)?"', f'href="/assets/site.css?v={VER}"', s2)
        s2 = re.sub(r'<script src="/assets/motion\.js(\?v=\w+)?" defer></script>', SCRIPT, s2)
        if SCRIPT not in s2:
            s2 = s2.replace("</body>", SCRIPT + "\n</body>", 1)
        if EARLY not in s2:
            s2 = re.sub(r"<script>\(function\(\)\{try\{var d=document\.documentElement.*?</script>\n?", "", s2)
            s2 = s2.replace("<head>", "<head>\n" + EARLY, 1)
        if s2 != s:
            f.write_text(s2, encoding="utf-8", newline="\n")
            done.append(f.stem)
    return done


if __name__ == "__main__":
    b = build("ja", SRC, ROOT)
    e = build("en", SRC_EN, ROOT / "en")
    r = refresh(set(b))
    print("built ja:", ", ".join(b))
    print("built en:", ", ".join(e))
    print("refreshed:", ", ".join(r))
