/* お問い合わせなどのフォーム（www に集めたもの）。Supabase の関数をそのまま呼ぶ（anon キーは公開してよい鍵。回数の制限・中身の確認は DB 側）
   <form class="form-v2" data-rpc="関数名" data-done="送れたときの文">
     各 input / select / textarea の name が、関数の引数（p_...）になる。type="checkbox" は true / false
     data-show-when="name=value" をつけた要素は、その値のときだけ出す
     <form data-compose="p_body" data-title="見出し"> にすると、data-line="項目名" の欄を「項目名：内容」の行にまとめて、その引数で送る
     data-param="role" をつけた select は、URL の ?role=xxx と同じ data-key の選択肢を選んでおく
   ?category=xxx が URL にあれば、name="p_category" の選択に入れる */
(() => {
  const cfg = window.QBOX_CONFIG || {};
  async function rpc(name, args) {
    if (!cfg.url || !cfg.key) throw new Error("いまは送れません。時間をおいてもう一度ためしてください。");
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
  window.SquadlyRpc = rpc;

  const params = new URLSearchParams(location.search);
  document.querySelectorAll("form[data-rpc]").forEach((form) => {
    const cat = params.get("category");
    const sel = form.querySelector('[name="p_category"]');
    if (cat && sel && [...sel.options].some((o) => o.value === cat)) sel.value = cat;

    form.querySelectorAll("select[data-param]").forEach((s) => {
      const o = [...s.options].find((x) => x.dataset.key && x.dataset.key === params.get(s.dataset.param));
      if (o) o.selected = true;
    });

    const toggles = [...form.querySelectorAll("[data-show-when]")];
    const sync = () => toggles.forEach((el) => {
      const [k, v] = el.dataset.showWhen.split("=");
      const f = form.querySelector(`[name="${k}"]`);
      const on = f && v.split("|").includes(f.value);
      el.hidden = !on;
      el.querySelectorAll("input,select,textarea").forEach((x) => { x.disabled = !on; });
    });
    form.addEventListener("change", sync);
    sync();

    const err = form.querySelector(".err");
    const btn = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (err) err.textContent = "";
      const args = {};
      form.querySelectorAll("input[name],select[name],textarea[name]").forEach((f) => {
        if (f.disabled) return;
        if (f.type === "checkbox") args[f.name] = f.checked;
        else if (f.dataset.type === "bool") args[f.name] = f.value === "true";
        else args[f.name] = f.value.trim();
      });
      if (form.dataset.compose) {
        const lines = [...form.querySelectorAll("[data-line]")].filter((f) => !f.disabled).map((f) => {
          const v = f.type === "checkbox" ? (f.checked ? "はい" : "いいえ") : f.value.trim();
          return v && `${f.dataset.line}：${f.tagName === "TEXTAREA" ? "\n" : ""}${v}`;
        });
        args[form.dataset.compose] = [form.dataset.title, ...lines].filter(Boolean).join("\n");
      }
      btn.disabled = true;
      try {
        const out = await rpc(form.dataset.rpc, args);
        const done = document.createElement("p");
        done.className = "ok";
        done.textContent = (form.dataset.done || "受け付けました。") + (typeof out === "number" ? `（受付番号 ${out}）` : "");
        const note = document.createElement("p");
        note.className = "muted";
        note.style.fontSize = "13px";
        note.textContent = "確認のメールが届かないときは、迷惑メールフォルダー（Gmail はプロモーションのタブも）を見てください。入っていたら「迷惑メールではない」にすると、次から届きます。noreply@squadly.jp からのメールを受け取れるようにしてください（携帯会社のメールは、受信の設定で squadly.jp を許可）。";
        form.replaceChildren(done, note);
        done.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (x) {
        if (err) err.textContent = x.message;
        btn.disabled = false;
      }
    });
  });

  // お問い合わせのやりとり（inquiry.html?t=...）
  const thread = document.getElementById("thread");
  if (thread) {
    const t = params.get("t") || "";
    const box = document.getElementById("thread-box");
    const head = document.getElementById("thread-head");
    const ok = /^[0-9a-f-]{36}$/i.test(t);
    const fmt = (iso) => new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
    const load = async () => {
      const d = ok ? await rpc("inquiry_thread", { p_token: t }) : null;
      if (!d) { head.textContent = "お問い合わせが見つかりません。メールのリンクをもう一度開いてください。"; box.hidden = true; return; }
      head.textContent = `受付番号 ${d.ticket_no}・${d.category}・${d.status === "closed" ? "対応が終わりました" : "対応中"}`;
      thread.replaceChildren(...d.messages.map((m) => {
        const li = document.createElement("li");
        li.className = m.kind === "staff" ? "staff" : "";
        const s = document.createElement("small");
        s.textContent = `${m.kind === "staff" ? "Squadly 運営" : "あなた"}・${fmt(m.at)}`;
        li.append(s, document.createTextNode(m.body));
        return li;
      }));
      box.hidden = false;
    };
    load().catch((x) => { head.textContent = x.message; });
    const f = document.getElementById("reply-form");
    f?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const ta = f.querySelector("textarea"), er = f.querySelector(".err"), b = f.querySelector("button");
      er.textContent = ""; b.disabled = true;
      try { await rpc("inquiry_customer_reply", { p_token: t, p_body: ta.value.trim() }); ta.value = ""; await load(); }
      catch (x) { er.textContent = x.message; }
      b.disabled = false;
    });
  }
})();
