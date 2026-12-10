/* 運営主催のイベントの一覧（Supabase の public_official_events。ログイン不要） */
(() => {
  const cfg = window.QBOX_CONFIG || {};
  const up = document.getElementById("ev-upcoming"), past = document.getElementById("ev-past");
  const FORMAT = { tournament: "トーナメント", league: "リーグ戦", meetup: "交流会" };
  const STATUS = { published: "受付中", closed: "受付終了", ongoing: "開催中", finished: "終了" };
  const ROLE = { guest: "ゲスト", caster: "実況", commentator: "解説", host: "MC", creator: "コラボ" };
  const fmt = (iso) => new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" });
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const safeUrl = (u) => (typeof u === "string" && /^https:\/\//.test(u) ? u : null);

  function card(ev) {
    const c = el("article", "ev-card");
    const tags = el("div", "ev-tags");
    tags.append(el("span", `ev-tag${ev.status === "published" || ev.status === "ongoing" ? " live" : ""}`, STATUS[ev.status] || ev.status));
    tags.append(el("span", "ev-tag", FORMAT[ev.format] || ev.format));
    tags.append(el("span", `ev-tag${ev.age_zone === "teen" ? " teen" : ""}`, ev.age_zone === "teen" ? "中高生" : "大学生など"));
    tags.append(el("span", "ev-tag", ev.game_name));
    c.append(tags, el("h3", null, ev.title), el("p", "ev-when", `${fmt(ev.starts_at)} 開始` + (ev.status === "published" ? `・${fmt(ev.entry_closes_at)} 締め切り` : "")));
    if (ev.prize) c.append(el("p", "ev-when", `賞品：${ev.prize}`));
    if (ev.guests && ev.guests.length) {
      const ul = el("ul", "ev-guests");
      ev.guests.forEach((g) => {
        const li = el("li");
        li.append(el("b", null, ROLE[g.role] || g.role));
        const u = safeUrl(g.url);
        if (u) { const a = el("a", null, g.name); a.href = u; a.rel = "noopener"; a.target = "_blank"; li.append(a); } else li.append(document.createTextNode(g.name));
        ul.append(li);
      });
      c.append(ul);
    }
    const act = el("div", "ev-actions");
    const join = el("a", "btn btn-primary", ev.status === "published" ? "参加する" : "くわしく見る");
    join.href = `https://app.squadly.jp/events/${encodeURIComponent(ev.id)}`; join.rel = "noopener";
    act.append(join);
    const s = safeUrl(ev.stream_url);
    if (s) { const a = el("a", "btn btn-ghost", "配信を見る"); a.href = s; a.rel = "noopener"; a.target = "_blank"; act.append(a); }
    c.append(act);
    return c;
  }

  async function load() {
    if (!cfg.url || !cfg.key) { up.replaceChildren(el("p", "muted", "開催予定のイベントは、近日このページでお知らせします。")); return; }
    try {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/public_official_events`, {
        method: "POST", headers: { "content-type": "application/json", apikey: cfg.key, authorization: `Bearer ${cfg.key}` }, body: JSON.stringify({ p_limit: 30 }),
      });
      if (!res.ok) throw new Error();
      const list = await res.json();
      const now = list.filter((e) => e.status !== "finished"), done = list.filter((e) => e.status === "finished");
      up.replaceChildren(...(now.length ? now.map(card) : [el("p", "muted", "いまは開催予定のイベントはありません。決まりしだい、ここと Squadly のお知らせでお知らせします。")]));
      past.replaceChildren(...(done.length ? done.map(card) : [el("p", "muted", "まだありません。")]));
    } catch {
      up.replaceChildren(el("p", "muted", "イベントを読み込めませんでした。時間をおいて開き直してください。"));
    }
  }
  load();
})();
