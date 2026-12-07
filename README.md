# スクワッドリー運営事務局 コーポレートサイト

HTML と CSS だけの静的サイト（ビルド不要）。GitHub Pages で公開している。

- ページ: `index.html`・`services.html`・`about.html`・`news.html`・`careers.html`・`contact.html`・`privacy.html`・`terms.html`・`404.html`
- 共通のスタイル: `assets/site.css`
- ヘッダー・フッターは各ページに同じものを書いている。メニューを変えるときは全ページを直す
- 手元で見る: `npx wrangler pages dev .（.html なしの URL も開ける）、または python -m http.server 8930` → http://localhost:8930/
