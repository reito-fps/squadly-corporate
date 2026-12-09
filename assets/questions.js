/* 質問箱（questions.html）
   - 送る: Supabase の qbox_submit（だれでも呼べる関数。NG ワード・回数の制限・URL や連絡先の拒否は DB 側で行う）
   - 一覧: qbox_public_list（REITO が答えたものだけ）
   アニメーション: 送ると紙が折れて紙飛行機が飛んでいく／答えのカードはタップでめくれる */
(() => {
  const cfg = window.QBOX_CONFIG || {};
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const form = $("qb-form"), body = $("qb-body"), count = $("qb-count"), msg = $("qb-msg"), submit = $("qb-submit"), paper = $("qb-paper");
  const cards = $("qb-cards"), empty = $("qb-empty"), more = $("qb-more"), total = $("qb-total"), flipAll = $("qb-flip-all");
  const MAX = 300;

  async function rpc(name, args) {
    if (!cfg.url || !cfg.key) throw new Error("いまは質問箱を準備中です。");
    const res = await fetch(`${cfg.url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: cfg.key, authorization: `Bearer ${cfg.key}` },
      body: JSON.stringify(args || {}),
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error((data && data.message) || "送れませんでした。時間をおいてもう一度ためしてください。");
    return data;
  }

  // ---- 文字数 ----
  const len = (s) => [...s.trim()].length;
  function updateCount() {
    const n = len(body.value);
    count.textContent = `${n} / ${MAX}`;
    count.classList.toggle("over", n > MAX);
  }
  body.addEventListener("input", updateCount);

  function say(text, kind) {
    msg.textContent = text;
    msg.className = `qb-msg ${kind || ""}`;
  }
  function shake() {
    if (reduce) return;
    paper.classList.remove("qb-shake");
    void paper.offsetWidth;
    paper.classList.add("qb-shake");
  }

  // ---- 紙飛行機 ----
  const PLANE = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 30 60 6 44 58 32 38Z" fill="currentColor"/><path d="M60 6 32 38l-2 16 8-12" fill="#1e2a4a" opacity=".55"/><path d="M4 30 32 38 60 6" fill="#fff" opacity=".35"/></svg>';
  function flyPlane(fromEl) {
    return new Promise((resolve) => {
      if (reduce || !Element.prototype.animate) return resolve();
      const r = fromEl.getBoundingClientRect();
      const sx = r.left + r.width / 2 - 28, sy = r.top + r.height / 2 - 28;
      const vw = window.innerWidth;
      const pts = [
        [sx, sy],
        [sx - 70, sy + 40],
        [sx + vw * 0.18, sy - 140],
        [sx + vw * 0.05, sy - 260],
        [vw + 120, -160],
      ];
      // 点を通るなめらかな線（軌跡）
      const svgNS = "http://www.w3.org/2000/svg";
      const trail = document.createElementNS(svgNS, "svg");
      trail.setAttribute("class", "qb-trail");
      const path = document.createElementNS(svgNS, "path");
      const c = pts.map(([x, y]) => [x + 28, y + 28]);
      path.setAttribute("d", `M${c[0]} C${c[1]} ${c[2]} ${c[3]} S${c[4]} ${c[4]}`);
      trail.appendChild(path);
      document.body.appendChild(trail);
      const plen = path.getTotalLength();
      path.style.strokeDasharray = `2 10`;
      const plane = document.createElement("div");
      plane.className = "qb-plane";
      plane.innerHTML = PLANE;
      document.body.appendChild(plane);

      // 線に沿って飛ばす
      const steps = 60, frames = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ease = t < 0.15 ? t * 0.6 : 0.09 + (t - 0.15) * (0.91 / 0.85);
        const p = path.getPointAtLength(plen * Math.min(1, ease));
        const q = path.getPointAtLength(Math.min(plen, plen * Math.min(1, ease) + 2));
        const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI + 22;
        const scale = 1 + Math.sin(t * Math.PI) * 0.35 - t * 0.35;
        frames.push({ transform: `translate(${p.x - 28}px, ${p.y - 28}px) rotate(${ang}deg) scale(${scale})`, opacity: t > 0.9 ? (1 - t) * 10 : 1 });
      }
      const fly = plane.animate(frames, { duration: 1500, easing: "cubic-bezier(.45,.05,.4,1)", fill: "forwards" });
      path.animate([{ strokeDashoffset: plen, opacity: 0 }, { strokeDashoffset: 0, opacity: 0.55, offset: 0.6 }, { opacity: 0 }], { duration: 1700, fill: "forwards" });
      fly.finished.then(() => {
        plane.remove();
        trail.remove();
        resolve();
      });
    });
  }

  function burst(el) {
    if (reduce || !Element.prototype.animate) return;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
      const d = document.createElement("span");
      d.className = "qb-burst";
      d.style.left = `${r.left + r.width / 2}px`;
      d.style.top = `${r.top + r.height / 2}px`;
      d.style.background = i % 3 ? "#2f6fed" : "#1e2a4a";
      document.body.appendChild(d);
      const a = (Math.PI * 2 * i) / 14, dist = 40 + Math.random() * 40;
      d.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) scale(.2)`, opacity: 0 }], {
        duration: 700,
        easing: "cubic-bezier(.2,.8,.2,1)",
      }).finished.then(() => d.remove());
    }
  }

  // ---- 送る ----
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = body.value.trim();
    if (len(text) < 5) {
      say("質問は5文字以上で書いてください。", "err");
      return shake();
    }
    if (len(text) > MAX) {
      say(`質問は${MAX}文字までです。`, "err");
      return shake();
    }
    submit.disabled = true;
    say("送っています…");
    try {
      await rpc("qbox_submit", { p_body: text, p_trap: form.website.value || null });
      paper.classList.add("is-folding");
      await new Promise((r) => setTimeout(r, reduce ? 0 : 380));
      await flyPlane(submit);
      body.value = "";
      updateCount();
      paper.classList.remove("is-folding");
      paper.classList.add("is-back");
      setTimeout(() => paper.classList.remove("is-back"), 700);
      say("届きました！ REITO が読んで、答えたらこのページに載せます。", "ok");
      burst(msg);
    } catch (err) {
      say(err.message, "err");
      shake();
    } finally {
      submit.disabled = false;
    }
  });

  // ---- 答えのカード ----
  const fmt = (iso) => new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" });
  const isNew = (iso) => Date.now() - new Date(iso).getTime() < 3 * 86400000;
  const FLIP = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        });
      }, { threshold: 0.15 })
    : null;

  function card(q, i) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `qb-card${isNew(q.answered_at) ? " qb-new" : ""}`;
    b.setAttribute("aria-pressed", "false");
    b.style.transitionDelay = reduce ? "0s" : `${(i % 6) * 70}ms`;
    const front = document.createElement("div");
    front.className = "qb-face qb-front";
    front.innerHTML = `<span class="qb-badge">${isNew(q.answered_at) ? "NEW・" : ""}QUESTION</span><p class="qb-text"></p><div class="qb-foot"><span>${fmt(q.asked_at)}</span><span class="qb-hint">${FLIP}答えを見る</span></div>`;
    front.querySelector(".qb-text").textContent = q.body;
    const back = document.createElement("div");
    back.className = "qb-face qb-back";
    back.innerHTML = `<span class="qb-badge">ANSWER</span><p class="qb-text"></p><div class="qb-foot"><span>${fmt(q.answered_at)}</span><span class="qb-sign">— REITO</span></div>`;
    back.querySelector(".qb-text").textContent = q.answer;
    const inner = document.createElement("div");
    inner.className = "qb-inner";
    inner.append(front, back);
    b.append(inner);
    b.setAttribute("aria-label", `質問：${q.body}。押すと答えを表示`);
    b.addEventListener("click", () => {
      const on = b.classList.toggle("is-flipped");
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? `答え：${q.answer}。押すと質問にもどる` : `質問：${q.body}。押すと答えを表示`);
    });
    if (io && !reduce) io.observe(b);
    else b.classList.add("is-in");
    return b;
  }

  let last = null, loaded = 0;
  async function load() {
    more.hidden = true;
    const sk = [];
    for (let i = 0; i < (loaded ? 3 : 6); i++) {
      const s = document.createElement("div");
      s.className = "qb-skeleton";
      cards.appendChild(s);
      sk.push(s);
    }
    try {
      const list = await rpc("qbox_public_list", { p_limit: 12, p_before: last });
      sk.forEach((s) => s.remove());
      list.forEach((q, i) => cards.appendChild(card(q, i)));
      loaded += list.length;
      if (list.length) last = list[list.length - 1].answered_at;
      empty.hidden = loaded > 0;
      more.hidden = list.length < 12;
    } catch (err) {
      sk.forEach((s) => s.remove());
      empty.hidden = false;
      empty.textContent = err.message;
    }
  }
  more.addEventListener("click", load);

  flipAll.addEventListener("click", () => {
    const all = [...cards.querySelectorAll(".qb-card")];
    const flip = all.some((c) => !c.classList.contains("is-flipped"));
    all.forEach((c, i) =>
      setTimeout(() => {
        c.classList.toggle("is-flipped", flip);
        c.setAttribute("aria-pressed", String(flip));
      }, reduce ? 0 : i * 60),
    );
    flipAll.textContent = flip ? "ぜんぶ質問にもどす" : "ぜんぶめくる";
  });

  // 受付の状態と件数
  rpc("qbox_public_status")
    .then((rows) => {
      const s = rows && rows[0];
      if (!s) return;
      total.textContent = s.answered_count ? `${s.answered_count}件` : "";
      if (!s.is_open) {
        body.disabled = true;
        submit.disabled = true;
        body.placeholder = s.closed_message;
      }
    })
    .catch(() => {});

  updateCount();
  load();
})();
