/* 質問箱の接続先（Supabase）。anon キーは公開してよい鍵（書き込みは qbox_submit の関数だけ）。
   本番の anon キーは Supabase の Project Settings → API Keys の「anon public」を入れる。 */
window.QBOX_CONFIG = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
  ? {
      url: "http://127.0.0.1:54321",
      key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0",
    }
  : {
      url: "https://htuyspbvywtnmktyvjla.supabase.co",
      key: "sb_publishable_9KQig68pMC92CXIMFQQQsw_31Pj7FnP", // 本番の Publishable key（公開してよい鍵）
    };
