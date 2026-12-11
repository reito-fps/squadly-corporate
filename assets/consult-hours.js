/* 相談窓口の受付の時間を、相談窓口の DB（consult_status）から読んで表示する。
   時間は相談員の画面（リーダー・責任者）で変えられるので、このサイトに手で書かない。
   読めない時は、HTML に書いてある時間がそのまま残る。

   data-consult="weekday"   … 平日の時間（例: 10:00〜18:00）
   data-consult="weekend"   … 土日祝の時間
   data-consult="now"       … いま受付中かどうか
   data-consult="upcoming"  … この先30日の休み・時間の変更（<ul>） */
(function () {
  var cfg = window.QBOX_CONFIG;
  if (!cfg || !cfg.key) return;
  var targets = document.querySelectorAll("[data-consult]");
  if (!targets.length) return;

  function each(name, fn) {
    document.querySelectorAll('[data-consult="' + name + '"]').forEach(fn);
  }
  function dayLabel(day) {
    var d = new Date(day + "T00:00:00+09:00");
    return new Intl.DateTimeFormat("ja-JP", { month: "long", day: "numeric", weekday: "short", timeZone: "Asia/Tokyo" }).format(d);
  }

  fetch(cfg.url + "/rest/v1/rpc/consult_status", {
    method: "POST",
    headers: { apikey: cfg.key, Authorization: "Bearer " + cfg.key, "Content-Type": "application/json" },
    body: "{}",
  })
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .then(function (s) {
      if (!s || !s.weekly) return;
      each("weekday", function (el) {
        el.textContent = s.weekly.weekday[0] + "〜" + s.weekly.weekday[1];
      });
      each("weekend", function (el) {
        el.textContent = s.weekly.weekend[0] + "〜" + s.weekly.weekend[1];
      });
      each("now", function (el) {
        el.textContent = s.open
          ? "いま受付中です"
          : s.in_hours
            ? "いまは相談員が少なく、受け付けていません"
            : s.opens
              ? "きょうの受付は " + s.opens + "〜" + s.closes + " です"
              : "きょうはお休みです";
        el.hidden = false;
      });
      each("upcoming", function (el) {
        var list = s.upcoming || [];
        el.innerHTML = "";
        list.forEach(function (u) {
          var li = document.createElement("li");
          li.textContent =
            dayLabel(u.day) + ": " + (u.kind === "closed" ? "お休み" : u.opens + "〜" + u.closes) + (u.note ? "（" + u.note + "）" : "");
          el.appendChild(li);
        });
        var box = el.closest("[data-consult-box]");
        if (box) box.hidden = list.length === 0;
      });
    })
    .catch(function () {});
})();
