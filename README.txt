SOSビーコン アプリ化 ― アップロード手順
==========================================

■ 1_DWA-site（防災情報センター本体）
  中身（index.html と sos フォルダ）を、本体リポジトリのトップに上書きアップロード。

■ 2_dwa-sos-repo（SOSアプリ単体）※インストールできない問題の対策
  1. GitHubで新しいリポジトリ「dwa-sos」を作成（Public）
  2. このフォルダの「中身」（index.html, manifest.webmanifest, sw.js, icons フォルダ）を
     リポジトリのトップにアップロード
  3. Settings → Pages → Branch を「main」「/(root)」にして Save
  4. 数分後、https://mkms0822-ops.github.io/dwa-sos/ で開けることを確認

  ※ 本体の「📲 アプリとして入れる」ボタンは、dwa-sos が公開されていれば自動でそちらを開きます
    （公開されていない間は、従来どおり本体内の sos/ を開きます）。
  ※ リポジトリ名やURLを変える場合は、本体 index.html の
    var SOS_APP_URL = 'https://mkms0822-ops.github.io/dwa-sos/';
    を書き換えてください。

■ 今後 SOSアプリを更新したとき
  sw.js の CACHE_NAME の末尾（日付など）を変更すると、利用者の端末も新しい版に入れ替わります。

■ それでもインストールできないとき
  SOSアプリの「📲 インストール」→「🩺 インストールできない原因を調べる」を押すと、
  その端末での原因が表示されます。「📋 診断結果をコピー」で内容をコピーできます。
