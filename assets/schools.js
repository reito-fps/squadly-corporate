/* 説明会のお申し込み（schools.html）
   送り先: Supabase の school_briefing_submit（だれでも呼べる関数。回数の制限と中身の確認は DB 側で行う） */
(() => {
  const cfg = window.QBOX_CONFIG || {};
  const form = document.getElementById("sc-form");
  const msg = document.getElementById("sc-msg");
  const btn = document.getElementById("sc-submit");
  if (!form) return;

  const say = (text, kind) => { msg.textContent = text; msg.className = `sc-msg ${kind || ""}`; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      const bad = form.querySelector(":invalid");
      say(bad && bad.name === "agree" ? "プライバシーポリシーへの同意が必要です。" : "必須の項目と、メールアドレスの形を確かめてください。", "err");
      if (bad) bad.focus();
      return;
    }
    const fd = new FormData(form);
    const p = {};
    for (const k of ["school_name", "school_kind", "prefecture", "members", "contact_name", "contact_role", "email", "phone", "format", "attendees", "preferred_dates", "message"]) {
      p[k] = String(fd.get(k) || "").trim();
    }
    p.interests = fd.getAll("interests").map(String);

    btn.disabled = true;
    say("送っています…");
    try {
      if (!cfg.url || !cfg.key) throw new Error("いまは受付の準備中です。お問い合わせからご連絡ください。");
      const res = await fetch(`${cfg.url}/rest/v1/rpc/school_briefing_submit`, {
        method: "POST",
        headers: { "content-type": "application/json", apikey: cfg.key, authorization: `Bearer ${cfg.key}` },
        body: JSON.stringify({ p, p_trap: String(fd.get("trap") || "") }),
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : null;
      if (!res.ok) throw new Error((data && data.message) || "送れませんでした。時間をおいてもう一度ためしてください。");
      form.reset();
      say("お申し込みを受け付けました。3営業日以内に、メールで日程のご相談をお送りします。", "ok");
    } catch (err) {
      say(err instanceof Error ? err.message : "送れませんでした。", "err");
    } finally {
      btn.disabled = false;
    }
  });
})();
