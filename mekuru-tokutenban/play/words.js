/* めくる得点板(app19)= 画面の言葉(日本語・英語)。変えたら python slots/app19/tools/fonts.py(画面の字だけに絞った字体を作り直す)。
   説明の字は、行の頭から書く(字体の確かめは、行の途中の説明も数える)。 */
(function (root) {
  "use strict";
  const ja = {
    app: "めくる得点板",
    /* 競技 */
    sp_tt: "卓球", sp_bad: "バドミントン", sp_vb: "バレーボール", sp_st: "ソフトテニス", sp_tn: "テニス", sp_free: "フリー",
    sp_free_note: "点を数えるだけ。どの競技にも、遊びにも",
    w_game: "ゲーム", w_set: "セット",
    /* 形式の言い方 */
    f_pt: "{0} 点", f_first: "{0} {1}先取", f_one: "1 {0}", f_match: "{0} {1}マッチ", f_free: "点を数えるだけ",
    f_tn: "{0} ゲーム", f_noad: "ノーアド", f_own: "自分で決めた形",
    no_game: "第 {0} ゲーム", no_set: "第 {0} セット", no_final: "最終ゲーム", no_final_set: "最終セット", no_tb: "タイブレーク", no_fg: "ファイナルゲーム",
    /* 盤 */
    undo: "元に戻す", redo: "やり直す", swap: "コートチェンジ", menu: "メニュー",
    serve: "サーブ", deuce: "デュース", gp_game: "ゲームポイント", gp_set: "セットポイント", mp: "マッチポイント",
    hint_tap: "数字を押すと 1 点", hint_flip: "下へめくると 1 点戻る", hint_sport: "競技は「メニュー」で選べます",
    hint_ok: "わかった",
    /* 終わりの帯 */
    end_game: "{0} が第 {1} ゲームを取りました", end_set: "{0} が第 {1} セットを取りました", end_match: "{0} の勝ち",
    next_game: "次のゲームへ", next_set: "次のセットへ", to_result: "結果を見る", next_s: "次へ", to_result_s: "結果",
    /* メニュー */
    m_title: "メニュー", m_new: "新しい試合", m_sport: "競技と形式", m_team: "チームと色", m_log: "記録", m_set: "設定", m_edit: "数字を直す", m_look: "数字の形",
    m_new_sub: "いまの試合を終えて、0 対 0 から",
    /* 新しい試合 */
    new_q: "いまの試合を終えますか", new_keep: "ここまでの点は、記録に残ります。", new_go: "終えて、新しい試合へ", new_stay: "続ける",
    /* 競技と形式 */
    s_title: "競技と形式", s_sport: "競技", s_pt: "1 ゲームの点", s_pt_set: "1 セットの点", s_count: "試合の長さ", s_games: "1 セットのゲーム数",
    s_noad: "ノーアド(40-40 の次の 1 点で決まる)", s_auto: "コートチェンジを自動でする",
    s_auto_note: "ゲームの終わりと、最終ゲームの途中で、左右が入れ替わります。",
    s_change: "形式を変えると、いまの試合は終わって、新しい試合になります。",
    s_use: "この形式で始める", s_same: "いまの形式です",
    s_own: "数字を自分で決める", s_own_pt: "何点で取るか", s_own_lead: "何点差で取るか", s_own_cap: "打ち切りの点", s_own_games: "何ゲーム取れば勝ちか", s_own_last: "最終ゲームだけの点", s_own_serve: "サーブは何本で交代か",
    s_own_none: "なし", s_own_same: "同じ", s_own_free: "決めない",
    /* チームと色 */
    t_title: "チームと色", t_name: "名前", t_color: "札の色", t_a: "チーム A", t_b: "チーム B", t_done: "決める", t_ph: "名前を入れる",
    t_title_line: "試合の題", t_title_ph: "例: 準決勝 第 2 コート", t_title_note: "盤のいちばん上に出ます。",
    c_orange: "オレンジ", c_white: "白", c_black: "黒", c_red: "赤", c_yellow: "黄", c_green: "緑", c_pink: "ピンク", c_kraft: "クラフト",
    /* 数字の形 */
    l_title: "数字の形", l_pick: "これにする",
    /* 数字を直す */
    e_title: "数字を直す", e_pts: "いまの点", e_games: "取ったゲーム", e_sets: "取ったセット", e_done: "直す", e_note: "「元に戻す」で、直す前に戻せます。",
    /* 記録 */
    g_title: "記録", g_none: "記録はまだありません", g_none_sub: "試合を終えると、ここに残ります。", g_live: "途中まで", g_del: "消す", g_del_q: "この記録を消しますか", g_share: "結果を送る",
    g_more: "古い記録が {0} 件あります", g_more_sub: "フル版にすると、全部の記録が見られます。", g_all: "{0} 件",
    g_win: "勝ち", g_draw: "引き分け",
    /* 結果 */
    r_title: "試合の結果", r_new: "新しい試合", r_share: "結果を送る", r_back: "盤に戻る", r_min: "{0} 分",
    r_made: "めくる得点板",
    /* 設定 */
    c_title: "設定", c_sound: "めくる音", c_vol: "音の大きさ", c_hap: "振動", c_voice: "点の読み上げ", c_voice_note: "点が入るたびに、審判のように点を言います。消音モードでも声が出ます。",
    c_loud: "消音モードでも音を鳴らす", c_zero: "1 けたの点に 0 を付ける", c_zero_note: "「7」を「07」と出します。",
    c_mark: "盤のすみにアプリの名前を出す",
    c_full: "フル版", c_full_have: "フル版をお使いです", c_restore: "購入を復元", c_privacy: "プライバシーポリシー", c_support: "サポート", c_ver: "版",
    c_other: "同じ作り手のアプリ", c_bingo: "まわるビンゴ", c_bingo_sub: "ビンゴの抽選機", c_wheel: "まわるルーレット", c_wheel_sub: "順番決め・くじ引き",
    c_rate: "App Store でレビューを書く",
    on: "入", off: "切",
    /* フル版 */
    p_title: "フル版", p_head: "試合を回す人のための道具が、ぜんぶ使えます",
    p_1: "点の読み上げ", p_1s: "点が入るたびに、声で点を言います。画面を見なくても、いまの点が分かります。",
    p_2: "記録をぜんぶ残す", p_2s: "無料は新しい\u00a03\u00a0件まで。フル版は\u00a0300\u00a0件まで残ります。",      /* 数字と単位の間は、折れない空白(句読点で折る時に「300 / 件」と分かれないように) */
    p_3: "札の色と数字の形", p_3s: "色 8 つ・数字の形 6 つから選べます。",
    p_4: "形式を自分で決める", p_4s: "何点で取るか・点差・打ち切り・ゲーム数を、数字で決められます。",
    p_5: "試合の題", p_5s: "大会の名前やコートの番号を、盤の上に出せます。",
    p_once: "一度の購入で、ずっと使えます。月額ではありません。",
    p_buy: "フル版にする", p_price: "{0}", p_wait: "お待ちください", p_no: "いまは購入できません",
    p_pending: "承認待ちです。承認されると、自動でフル版になります。", p_failed: "購入できませんでした。時間をおいて、もう一度お試しください。", p_nothing: "このApple アカウントに、購入の記録は見つかりませんでした。",
    p_thanks: "フル版になりました。ありがとうございます。",
    p_free: "得点板そのものは、無料のままずっと使えます。広告は出ません。",
    lock: "フル版",
    /* こまごま */
    close: "閉じる", back: "戻る", cancel: "キャンセル", ok: "OK", del: "消す",
    share_text: "{0} {1} - {2} {3}", share_tail: "めくる得点板",
    toast_undo: "元に戻しました", toast_swap: "コートチェンジ", toast_saved: "記録に残しました", toast_none: "戻す物はありません", toast_locked: "このゲームは決まりました。下の帯から次へ進めます",
  };
  const en = {
    app: "Flipcard",
    sp_tt: "Table Tennis", sp_bad: "Badminton", sp_vb: "Volleyball", sp_st: "Soft Tennis", sp_tn: "Tennis", sp_free: "Free Count",
    sp_free_note: "Just count points. For any sport or game",
    w_game: "game", w_set: "set",
    f_pt: "{0} pts", f_first: "first to {0} {1}s", f_one: "1 {0}", f_match: "best of {0}", f_free: "just count",
    f_tn: "{0} games", f_noad: "no-ad", f_own: "custom format",
    no_game: "GAME {0}", no_set: "SET {0}", no_final: "FINAL GAME", no_final_set: "FINAL SET", no_tb: "TIEBREAK", no_fg: "FINAL GAME",
    undo: "Undo", redo: "Redo", swap: "Switch sides", menu: "Menu",
    serve: "Serve", deuce: "DEUCE", gp_game: "GAME POINT", gp_set: "SET POINT", mp: "MATCH POINT",
    hint_tap: "Tap a number to add a point", hint_flip: "Flip it down to take one back", hint_sport: "Pick your sport in Menu",
    hint_ok: "Got it",
    end_game: "{0} wins game {1}", end_set: "{0} wins set {1}", end_match: "{0} wins",
    next_game: "Next game", next_set: "Next set", to_result: "See the result", next_s: "Next", to_result_s: "Result",
    m_title: "Menu", m_new: "New match", m_sport: "Sport and format", m_team: "Teams and colors", m_log: "History", m_set: "Settings", m_edit: "Fix the numbers", m_look: "Number style",
    m_new_sub: "End this match and start from 0-0",
    new_q: "End this match?", new_keep: "The score so far is saved to History.", new_go: "End it and start new", new_stay: "Keep playing",
    s_title: "Sport and format", s_sport: "Sport", s_pt: "Points per game", s_pt_set: "Points per set", s_count: "Match length", s_games: "Games per set",
    s_noad: "No-ad (next point wins at 40-40)", s_auto: "Switch sides automatically",
    s_auto_note: "Sides switch after each game and midway through the final game.",
    s_change: "Changing the format ends this match and starts a new one.",
    s_use: "Start with this format", s_same: "This is the current format",
    s_own: "Set your own numbers", s_own_pt: "Points to win a game", s_own_lead: "Win by", s_own_cap: "Hard cap", s_own_games: "Games to win the match", s_own_last: "Points in the final game", s_own_serve: "Serves before change",
    s_own_none: "None", s_own_same: "Same", s_own_free: "Open",
    t_title: "Teams and colors", t_name: "Name", t_color: "Card color", t_a: "Team A", t_b: "Team B", t_done: "Done", t_ph: "Enter a name",
    t_title_line: "Match title", t_title_ph: "e.g. Semifinal, Court 2", t_title_note: "Shown at the top of the board.",
    c_orange: "Orange", c_white: "White", c_black: "Black", c_red: "Red", c_yellow: "Yellow", c_green: "Green", c_pink: "Pink", c_kraft: "Kraft",
    l_title: "Number style", l_pick: "Use this",
    e_title: "Fix the numbers", e_pts: "Points now", e_games: "Games won", e_sets: "Sets won", e_done: "Fix", e_note: "Undo brings back the numbers from before.",
    g_title: "History", g_none: "No matches yet", g_none_sub: "A match shows up here when you end it.", g_live: "unfinished", g_del: "Delete", g_del_q: "Delete this match?", g_share: "Share the result",
    g_more: "{0} older matches", g_more_sub: "The full version shows every match.", g_all: "{0} matches",
    g_win: "WIN", g_draw: "DRAW",
    r_title: "Result", r_new: "New match", r_share: "Share the result", r_back: "Back to the board", r_min: "{0} min",
    r_made: "Flipcard Scoreboard",
    c_title: "Settings", c_sound: "Flip sound", c_vol: "Volume", c_hap: "Haptics", c_voice: "Score announcer", c_voice_note: "Calls the score after every point, like an umpire. It speaks even in silent mode.",
    c_loud: "Play sounds in silent mode", c_zero: "Leading zero", c_zero_note: "Shows 7 as 07.",
    c_mark: "Show the app name in the corner",
    c_full: "Full version", c_full_have: "You have the full version", c_restore: "Restore purchase", c_privacy: "Privacy Policy", c_support: "Support", c_ver: "Version",
    c_other: "More from the maker", c_bingo: "Tumble Bingo", c_bingo_sub: "Bingo caller", c_wheel: "Tumble Wheel", c_wheel_sub: "Spin the wheel",
    c_rate: "Write a review on the App Store",
    on: "On", off: "Off",
    p_title: "Full version", p_head: "Every tool for the person who runs the match",
    p_1: "Score announcer", p_1s: "Calls the score after every point, so players know it without looking.",
    p_2: "Full history", p_2s: "Free keeps the latest 3 matches. The full version keeps 300.",
    p_3: "Card colors and number styles", p_3s: "Pick from 8 colors and 6 number styles.",
    p_4: "Your own format", p_4s: "Set the points, the win-by margin, the cap and the number of games.",
    p_5: "Match title", p_5s: "Show the event name or court number at the top of the board.",
    p_once: "One purchase, yours to keep. No subscription.",
    p_buy: "Get the full version", p_price: "{0}", p_wait: "One moment", p_no: "Not available right now",
    p_pending: "Waiting for approval. It unlocks by itself once approved.", p_failed: "The purchase did not go through. Please try again later.", p_nothing: "No purchase was found for this Apple Account.",
    p_thanks: "You now have the full version. Thank you.",
    p_free: "The scoreboard itself stays free. There are no ads.",
    lock: "FULL",
    close: "Close", back: "Back", cancel: "Cancel", ok: "OK", del: "Delete",
    share_text: "{0} {1} - {2} {3}", share_tail: "Flipcard Scoreboard",
    toast_undo: "Undone", toast_swap: "Sides switched", toast_saved: "Saved to History", toast_none: "Nothing to undo", toast_locked: "This game is decided. Go on from the bar below",
  };
  root.FS_WORDS = { ja, en };
  if (typeof module !== "undefined" && module.exports) module.exports = root.FS_WORDS;
})(typeof window !== "undefined" ? window : globalThis);
