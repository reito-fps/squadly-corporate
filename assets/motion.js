// コーポレートサイトの動き（ライブラリなし・小さく）
// - スクロールで要素が現れる（data-reveal、data-stagger で子を順に）
// - 数字が増える（data-count="1234"、data-suffix="+"）
// - 見出しの文字が順に出る（.split-text）
// - ヘッダーの影・読んだ量のバー・上に戻るボタン
// - メニュー（サービスのメガメニュー・スマホのハンバーガー）
// - カードの光（.spot がマウスを追う）
// 「視差効果を減らす」の設定の人には、動きを出さずにそのまま見せる
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  // ── メニュー ──
  const body = document.body;
  const burger = document.querySelector(".burger");
  burger?.addEventListener("click", () => {
    const open = body.classList.toggle("nav-open");
    burger.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll(".has-menu").forEach((m) => {
    const btn = m.querySelector(".menu-btn");
    const set = (open) => { m.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); set(!m.classList.contains("open")); });
    if (window.matchMedia("(hover: hover) and (min-width: 981px)").matches) {
      let t;
      m.addEventListener("mouseenter", () => { clearTimeout(t); set(true); });
      m.addEventListener("mouseleave", () => { t = setTimeout(() => set(false), 160); });
    }
    document.addEventListener("click", (e) => { if (!m.contains(e.target)) set(false); });
    m.addEventListener("keydown", (e) => { if (e.key === "Escape") { set(false); btn.focus(); } });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && body.classList.contains("nav-open")) burger?.click(); });

  // ── ヘッダー・読んだ量・上に戻る ──
  const header = document.querySelector(".site-header");
  const bar = document.createElement("div");
  bar.className = "progress";
  body.prepend(bar);
  const top = document.createElement("button");
  top.className = "to-top";
  top.type = "button";
  top.setAttribute("aria-label", "ページの上に戻る");
  top.textContent = "↑";
  top.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
  body.append(top);
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    header?.classList.toggle("scrolled", y > 8);
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    top.classList.toggle("show", y > 900);
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ── 見出しの文字を順に出す ──
  document.querySelectorAll(".split-text").forEach((el) => {
    if (reduce) return;
    let i = 0;
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          // 英語は単語ごと（文字ごとにすると、単語の途中で折り返してしまう）。日本語は1文字ずつ
          const pieces = document.documentElement.lang === "en" ? child.textContent.split(/(\s+)/) : [...child.textContent];
          for (const ch of pieces) {
            if (ch.trim() === "") { frag.append(ch); continue; }
            const s = document.createElement("span");
            s.className = "w";
            s.style.animationDelay = `${0.15 + i++ * 0.035}s`;
            s.textContent = ch;
            frag.append(s);
          }
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          walk(child);
        }
      }
    };
    walk(el);
    el.setAttribute("aria-label", el.textContent);
  });

  // ── 古い形のページ（data-reveal を書いていない）も、ブロックごとに現れるようにする ──
  if (document.querySelectorAll("[data-reveal]").length < 3) {
    document.querySelectorAll("main section > .wrap:not(.guide) > *, main .grid > *").forEach((el, i) => {
      if (!el.closest("[data-reveal]")) { el.setAttribute("data-reveal", ""); el.style.setProperty("--d", `${(i % 4) * 0.06}s`); }
    });
  }

  // ── 順に現れる ──
  document.querySelectorAll("[data-stagger]").forEach((parent) => {
    const step = Number(parent.dataset.stagger) || 0.08;
    [...parent.children].forEach((c, i) => {
      if (!c.hasAttribute("data-reveal")) c.setAttribute("data-reveal", "");
      c.style.setProperty("--d", `${(i * step).toFixed(2)}s`);
    });
  });

  // ── 数字が増える ──
  const count = (el) => {
    const end = Number(el.dataset.count);
    const suffix = el.dataset.suffix ?? "";
    if (reduce || !Number.isFinite(end)) { el.textContent = end.toLocaleString("ja-JP") + suffix; return; }
    const dur = 1400;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = v.toLocaleString("ja-JP") + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const targets = document.querySelectorAll("[data-reveal], [data-count], [data-ink], .pen");
  if (!("IntersectionObserver" in window) || reduce) {
    targets.forEach((el) => { el.classList.add("in"); if (el.dataset.count) count(el); });
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("in");
        if (e.target.dataset.count) count(e.target);
        io.unobserve(e.target);
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    targets.forEach((el) => io.observe(el));
  }

  // ── カードの光 ──
  if (!reduce) {
    document.querySelectorAll(".spot").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });
  }

  // ── カード全体をリンクにする（中の「くわしく」へ） ──
  document.querySelectorAll(".card[data-href]").forEach((card) => {
    card.style.cursor = "pointer";
    card.addEventListener("click", (e) => {
      if (e.target.closest("a, button")) return;
      location.href = card.dataset.href;
    });
  });
})();

// ── 2027 大型リニューアル: 明るさ・文字の大きさ・ロードマップ・安全の体験・コピー ──
(() => {
  const d = document.documentElement;
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 保存できなくても動かす */ } };

  // 明るさ（はじめは端末の設定に合わせる。押したら覚える）
  document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
    const sync = () => b.setAttribute("aria-pressed", String(d.dataset.theme === "dark"));
    sync();
    b.addEventListener("click", () => { d.dataset.theme = d.dataset.theme === "dark" ? "light" : "dark"; save("theme", d.dataset.theme); sync(); });
  });
  // 文字の大きさ（ふつう → 大きい → もっと大きい → ふつう）
  document.querySelectorAll("[data-size-toggle]").forEach((b) => {
    b.addEventListener("click", () => { const n = (Number(d.dataset.fs || 0) + 1) % 3; d.dataset.fs = String(n); save("fs", String(n)); });
  });

  // ロードマップ: 読んだところまで線が伸びる・種類で絞る
  const road = document.querySelector(".road");
  if (road) {
    const tick = () => {
      const r = road.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height));
      road.style.setProperty("--road", p.toFixed(3));
    };
    addEventListener("scroll", () => requestAnimationFrame(tick), { passive: true });
    tick();
    document.querySelectorAll(".road-filter button").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.k;
      document.querySelectorAll(".road-filter button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      road.querySelectorAll(".step").forEach((s) => { s.hidden = k !== "all" && !(s.dataset.k || "").split(" ").includes(k); });
      tick();
    }));
  }

  // 安全の体験: 連絡先・URL・SNS の ID を書くと止まる（このページの中だけで動く見本。どこにも送らない）
  const ta = document.querySelector("[data-demo-text]");
  if (ta) {
    const out = document.querySelector("[data-demo-verdict]");
    const view = document.querySelector("[data-demo-view]");
    const ja = d.lang !== "en";
    const rules = [
      [/(0\d{1,4}[-ー−\s]?\d{1,4}[-ー−\s]?\d{3,4})/g, ja ? "電話番号" : "phone number"],
      [/[\w.+-]+@[\w-]+\.[\w.-]+/g, ja ? "メールアドレス" : "email address"],
      [/https?:\/\/\S+|www\.\S+/gi, "URL"],
      [/(line|ライン|インスタ|insta|discord|ディスコ|x\s?id|twitter|tiktok)\s*[:：]?\s*@?[\w.]{2,}/gi, ja ? "ほかの SNS の ID" : "other social media ID"],
      [/(?:\bid|ＩＤ|アイディー|ユーザー名)\s*[:：は]?\s*@?[A-Za-z0-9_.]{3,}/gi, ja ? "ほかの SNS の ID" : "other social media ID"],
      [/(?<![\w.])@[A-Za-z0-9_.]{3,}/g, ja ? "SNS の ID" : "social media handle"],
    ];
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const check = () => {
      const text = ta.value;
      const hits = new Set();
      let marked = esc(text);
      for (const [re, label] of rules) {
        if (re.test(text)) {
          hits.add(label);
          re.lastIndex = 0;
          marked = marked.replace(new RegExp(re.source, re.flags), (m) => `<mark>${m}</mark>`);
        }
        re.lastIndex = 0;
      }
      view.innerHTML = marked || (ja ? "（ここに送る前の文が出ます）" : "(Your message preview)");
      if (!text.trim()) { out.className = "verdict"; out.textContent = ""; return; }
      if (hits.size) { out.className = "verdict ng"; out.textContent = ja ? `送れません: ${[...hits].join("・")}が入っています。Squadly では、連絡先を外に出さないようにしています。` : `Blocked: contains ${[...hits].join(", ")}. Squadly keeps contact details from leaving the app.`; }
      else { out.className = "verdict ok"; out.textContent = ja ? "送れます（実際のサービスでは、このほかにも自動の確認と、通報への運営の対応があります）" : "OK to send (the real app also runs other automatic checks, and staff act on reports)"; }
    };
    ta.addEventListener("input", check);
    check();
  }
  const age = document.querySelector("[data-demo-age]");
  if (age) {
    const draw = () => {
      const teen = age.value === "teen";
      document.querySelectorAll(".zone").forEach((z) => z.classList.toggle("on", (z.dataset.zone === "teen") === teen));
      const note = document.querySelector("[data-demo-zone-note]");
      if (note) note.textContent = d.lang === "en"
        ? (teen ? "You can only see and talk with students aged 13–17. Adults cannot find you." : "You can only see adults (18+). Teen students are hidden from you.")
        : (teen ? "中高生のエリアの人とだけ、見たり話したりできます。大人からは見つけられません。" : "大学生以上のエリアの人とだけつながれます。中高生は見えません。");
    };
    age.addEventListener("change", draw);
    draw();
  }

  // 色の番号などをコピー
  document.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); const t = b.textContent; b.textContent = d.lang === "en" ? "Copied" : "コピーしました"; setTimeout(() => (b.textContent = t), 1400); } catch { /* 何もしない */ }
  }));
})();

// ── ガイドラインの目次: 見出しから作り、いま読んでいるところを光らせる ──
(() => {
  const toc = document.querySelector("[data-toc]");
  const art = document.querySelector(".article");
  if (!toc || !art) return;
  const secs = [...art.querySelectorAll(":scope > section[id]")];
  const ol = document.createElement("ol");
  for (const s of secs) {
    const h = s.querySelector("h2");
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = `#${s.id}`;
    a.textContent = h ? h.textContent : s.id;
    li.append(a);
    ol.append(li);
  }
  toc.append(ol);
  const links = [...ol.querySelectorAll("a")];
  // 画面の上から25%の線を、いま越えている最後の見出しを「いま読んでいるところ」にする
  let ticking = false;
  const mark = () => {
    ticking = false;
    const line = innerHeight * 0.25;
    let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top <= line) cur = s;
    links.forEach((l) => l.classList.toggle("here", l.getAttribute("href") === `#${cur.id}`));
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();
})();
