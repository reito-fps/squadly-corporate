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
          for (const ch of child.textContent) {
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
    document.querySelectorAll("main section > .wrap > *, main .grid > *").forEach((el, i) => {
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
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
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
