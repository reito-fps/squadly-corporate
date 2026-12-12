/* 会社サイトのお知らせ。社内ポータルの「サイトの中身 → 会社サイトのお知らせ」で書いたものを、
   DB（public_corporate_news）から読んで <ul class="news" data-news> の先頭に足す。
   読めない時は、HTML に書いてあるお知らせがそのまま残る。

   data-news="all" … お知らせのページ（すべて）
   data-news="top" … トップ（「トップにも出す」にしたもの・新しい5件） */
(function () {
  var cfg = window.QBOX_CONFIG;
  if (!cfg || !cfg.key) return;
  var lists = document.querySelectorAll("ul.news[data-news]");
  if (!lists.length) return;

  function safeUrl(u) {
    return /^\/[A-Za-z0-9\/_#?=&.-]*$/.test(u) || /^https:\/\/[A-Za-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/.test(u) ? u : null;
  }
  function item(n) {
    var li = document.createElement("li");
    var t = document.createElement("time");
    t.dateTime = n.published_on;
    t.textContent = n.published_on.replace(/-/g, ".");
    var c = document.createElement("span");
    c.className = "cat";
    c.textContent = n.category;
    var b = document.createElement("span");
    b.textContent = n.body;
    var url = n.link_url && safeUrl(n.link_url);
    if (url) {
      var a = document.createElement("a");
      a.href = url;
      a.textContent = n.link_text || "くわしく";
      if (/^https:/.test(url)) {
        a.target = "_blank";
        a.rel = "noopener";
      }
      b.appendChild(document.createTextNode(" "));
      b.appendChild(a);
    }
    li.appendChild(t);
    li.appendChild(c);
    li.appendChild(b);
    return li;
  }

  lists.forEach(function (ul) {
    var top = ul.getAttribute("data-news") === "top";
    fetch(cfg.url + "/rest/v1/rpc/public_corporate_news", {
      method: "POST",
      headers: { apikey: cfg.key, Authorization: "Bearer " + cfg.key, "Content-Type": "application/json" },
      body: JSON.stringify({ p_limit: top ? 5 : 50, p_top: top }),
    })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (rows) {
        if (!rows || !rows.length) return;
        var first = ul.firstChild;
        rows.forEach(function (n) {
          ul.insertBefore(item(n), first);
        });
        if (top) {
          // トップは5件まで（HTML に書いてある古いものを消す）
          while (ul.children.length > 5) ul.removeChild(ul.lastChild);
        }
      })
      .catch(function () {});
  });
})();
