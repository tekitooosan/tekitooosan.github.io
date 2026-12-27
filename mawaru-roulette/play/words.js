/* まわるルーレット(app16)= 画面の言葉(日本語・英語)。iPhone でふつうに使われている言葉・です ます・1 行に 1 つの事。
   {0} {1} … は、後から入る字。言葉を変えたら python slots/app16/tools/fonts.py を走らせ直す(字体に入る字が変わる)。 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MR_WORDS = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const ja = {
    app: "まわるルーレット",
    go: "まわす", wait: "…", autoStop: "自動を止める",
    kItems: "{0} ITEMS", kLeft: "LEFT {0} / {1}",
    hint: "「まわす」か、指ではじくと回ります。", hintNone: "項目がありません。えんぴつのボタンで入れてください。",
    nth: "<b>{0}</b> 回目", left: "のこり <b>{0}</b>",
    empty: "当たった項目が、ここに並びます。",
    winTag: "当たり", winNth: "{0} 番目",
    done: "ぜんぶ当たりました", doneBody: "盤に、項目が残っていません。", again: "はじめから", close: "閉じる", cancel: "キャンセル", ok: "OK", back: "戻る",
    defName: "きょうのごはん", defItems: "カレー|ラーメン|おすし|やきにく|パスタ|うどん|ハンバーグ|ぎょうざ",

    menu: "メニュー",
    sSound: "音", vol: "音量", voice: "当たった項目を読み上げる", voiceVol: "声の大きさ", loud: "マナーモードでも鳴らす", loudSub: "切の時、マナーモードでは音が出ません", test: "音を試す",
    mixNote: "ほかのアプリの音楽と、いっしょに鳴ります。",
    sSpin: "まわし方", speed: "長さ", fast: "はやい", normal: "ふつう", slow: "じっくり", big: "結果を大きく出す", auto: "自動で続けて回す", autoSub: "決めた秒おきに、次を回します", off: "切", sec: "{0} 秒",
    sThis: "このルーレット", stats: "記録", statsSub: "当たった回数を見ます", send: "ルーレットを送る", sendSub: "QR コードかリンクで、同じ物を開けます", undo: "1 つ戻す", undoSub: "最後の結果を取り消します", refill: "外した項目を戻す", refillSub: "記録は、そのまま残ります", refilled: "項目を盤に戻しました。",
    sAbout: "このアプリ", fair: "抽選のしくみ", getApp: "アプリを入れる", getAppSub: "iPhone・iPad(App Store)", restore: "購入を復元", privacy: "プライバシーポリシー", support: "サポート", ver: "バージョン", full: "フル版",

    undoQ: "「{0}」を取り消しますか?", undoYes: "取り消す", undoNone: "まだ回していません。", undone: "「{0}」を取り消しました。",

    listTitle: "ルーレットの一覧", listNew: "新しく作る", listCount: "{0} 個", copy: "コピー", del: "削除", delQ: "削除しますか?", delBody: "「{0}」の項目と記録が消えます。", delYes: "削除する", delLast: "最後の 1 つは削除できません。", copied: "コピーしました。", copyName: "{0} のコピー",

    editNew: "ルーレットを作る", editTitle: "ルーレットを変える", name: "名前", namePh: "例: 掃除当番", newName: "ルーレット {0}", itemPh: "項目",
    addRow: "行を足す", paste: "まとめて入れる", pasteNote: "1 行に 1 つずつ、書くか貼り付けてください。", pasteAdd: "項目に足す", nums: "数字を入れる", numFrom: "はじめの数字", numTo: "おわりの数字", numAdd: "この数字を足す", numCount: "ぜんぶで {0} 個", clearAll: "ぜんぶ消す",
    sOpt: "回し方の決まり", drop: "当たったら外す", dropSub: "順番決め・席替えに。同じ項目は 2 回出ません", weights: "当たりやすさを変える", weightsSub: "数が大きいほど、当たりやすくなります", weight: "当たりやすさ",
    total: "ぜんぶで {0} 個", need2: "項目を 2 つ以上入れてください。", editDone: "これで決める", tipColor: "丸 = 色。押すと変わります", tipFree: "無料では 20 個まで入ります",
    w21: "21 個目からの項目", w4: "4 つ目からのルーレット", maxItems: "項目は 100 個までです。", maxWheels: "ルーレットは 50 個までです。",

    statsTitle: "記録", statsTotal: "<b>{0}</b> 回 まわしました", statsNone: "まだ回していません。", statsNote1: "橙の棒 = 当たった割合", statsNote2: "黒い線 = 当たりやすさのとおりの割合", statsNote3: "回数が少ない間は、かたよって見えます",
    statsSend: "結果を送る", statsClear: "記録を消す", clearQ: "記録を消しますか?", clearBody: "当たった回数と、出た順が消えます。外した項目は、盤に戻ります。", clearYes: "消す", cleared: "記録を消しました。", sendHead: "「{0}」の結果", sendNone: "まだ結果がありません。",

    sendTitle: "ルーレットを送る", sendLead: "相手のスマホで、読み取ってください。", send1: "同じルーレットが開きます", send2: "アプリは要りません(ブラウザで回せます)", send3: "記録は送りません", sendLink: "リンクを送る", sendBig: "項目が多いので、QR コードにできません。リンクで送ってください。", linkCopied: "リンクをコピーしました。",
    inTitle: "ルーレットが届きました", inBody: "「{0}」({1} 個)を、一覧に足しますか?", inYes: "足す", openApp: "アプリで開く", inBad: "このリンクは、読めませんでした。", inAdded: "「{0}」を足しました。",

    fairTitle: "抽選のしくみ", fair1: "どれに止まるかは、回す前に決めます", fair2: "乱数は、iPhone の暗号用の物です", fair3: "当たる確率は、当たりやすさのとおりです", fair4: "回す強さや向きは、結果を変えません", fair5: "抽選の中身は、外へ送りません",

    payTitle: "フル版", payLead: "「{0}」は、フル版で使えます。", payLeadAll: "フル版にすると、次の 5 つが使えます。", payHave: "フル版をお使いです。ありがとうございます。",
    pay1: "項目を 100 個まで入れられます", pay2: "ルーレットを 50 個まで保存できます", pay3: "当たった項目を声で読み上げます", pay4: "自動で続けて回せます", pay5: "結果の一覧を送れます",
    payBuy: "フル版にする {0}", payBuyNo: "フル版にする", payOnce: "支払いは 1 回だけです(月額ではありません)", payFree: "無料のままでも、項目 20 個・ルーレット 3 つまで使えます", payNoAds: "広告は出ません", payBusy: "お待ちください…",
    payPending: "承認を待っています。承認されると、自動でフル版になります。", payFailed: "購入できませんでした。時間をおいて、もう一度お試しください。", payNothing: "購入の記録が見つかりませんでした。", payDone: "フル版になりました。",
    payWeb: "フル版は、iPhone・iPad のアプリで使えます。", storeBtn: "App Store で見る",
    sayTest: "読み上げのテストです", testNote: "聞こえない時は、iPhone の音量と、上の「マナーモードでも鳴らす」を見てください。",
    fail: "読み込めませんでした。アプリを開き直してください。",
  };
  const en = {
    app: "Tumble Wheel",
    go: "SPIN", wait: "…", autoStop: "STOP AUTO",
    kItems: "{0} ITEMS", kLeft: "LEFT {0} / {1}",
    hint: "Tap SPIN, or flick the wheel.", hintNone: "No items yet. Tap the pencil to add some.",
    nth: "Spin <b>{0}</b>", left: "<b>{0}</b> left",
    empty: "Results show up here.",
    winTag: "WINNER", winNth: "No. {0}",
    done: "All items picked", doneBody: "Nothing is left on the wheel.", again: "Start Over", close: "Close", cancel: "Cancel", ok: "OK", back: "Back",
    defName: "Dinner Tonight", defItems: "Pizza|Sushi|Burgers|Tacos|Pasta|Ramen|Curry|Salad",

    menu: "Menu",
    sSound: "Sound", vol: "Volume", voice: "Read the Result Aloud", voiceVol: "Voice Volume", loud: "Play in Silent Mode", loudSub: "When off, Silent Mode mutes the sounds", test: "Test Sound",
    mixNote: "Plays together with music from other apps.",
    sSpin: "Spinning", speed: "Length", fast: "Short", normal: "Normal", slow: "Long", big: "Show Result Full Screen", auto: "Auto-Spin", autoSub: "Spins again after the set time", off: "Off", sec: "{0} s",
    sThis: "This Wheel", stats: "Results", statsSub: "See how often each item came up", send: "Send This Wheel", sendSub: "Open the same wheel from a QR code or link", undo: "Undo Last Spin", undoSub: "Removes the last result", refill: "Put Items Back", refillSub: "Results are kept", refilled: "Items are back on the wheel.",
    sAbout: "About", fair: "How the Draw Works", getApp: "Get the App", getAppSub: "iPhone and iPad (App Store)", restore: "Restore Purchase", privacy: "Privacy Policy", support: "Support", ver: "Version", full: "FULL",

    undoQ: "Undo “{0}”?", undoYes: "Undo", undoNone: "No spins yet.", undone: "“{0}” was undone.",

    listTitle: "Wheels", listNew: "New Wheel", listCount: "{0} items", copy: "Duplicate", del: "Delete", delQ: "Delete this wheel?", delBody: "“{0}” and its results will be removed.", delYes: "Delete", delLast: "You can’t delete the last wheel.", copied: "Duplicated.", copyName: "{0} Copy",

    editNew: "New Wheel", editTitle: "Edit Wheel", name: "Name", namePh: "e.g. Chores", newName: "Wheel {0}", itemPh: "Item",
    addRow: "Add Row", paste: "Paste a List", pasteNote: "Type or paste one item per line.", pasteAdd: "Add Items", nums: "Add Numbers", numFrom: "First Number", numTo: "Last Number", numAdd: "Add These Numbers", numCount: "{0} in total", clearAll: "Clear All",
    sOpt: "Rules", drop: "Remove After Picked", dropSub: "For turn order and seating. No item comes up twice", weights: "Change the Odds", weightsSub: "A bigger number comes up more often", weight: "Odds",
    total: "{0} in total", need2: "Add at least 2 items.", editDone: "Done", tipColor: "Circle = color. Tap to change", tipFree: "Up to 20 items for free",
    w21: "More than 20 items", w4: "More than 3 wheels", maxItems: "A wheel holds up to 100 items.", maxWheels: "You can keep up to 50 wheels.",

    statsTitle: "Results", statsTotal: "<b>{0}</b> spins", statsNone: "No spins yet.", statsNote1: "Orange bar = how often it came up", statsNote2: "Black line = its share by the odds", statsNote3: "With few spins, results look uneven",
    statsSend: "Send Results", statsClear: "Clear Results", clearQ: "Clear the results?", clearBody: "Counts and the order of results are removed. Picked items go back on the wheel.", clearYes: "Clear", cleared: "Results cleared.", sendHead: "Results of “{0}”", sendNone: "No results yet.",

    sendTitle: "Send This Wheel", sendLead: "Scan this with the other phone.", send1: "The same wheel opens", send2: "No app needed (it spins in the browser)", send3: "Results are not sent", sendLink: "Send a Link", sendBig: "Too many items for a QR code. Send a link instead.", linkCopied: "Link copied.",
    inTitle: "A wheel arrived", inBody: "Add “{0}” ({1} items) to your wheels?", inYes: "Add", openApp: "Open in App", inBad: "This link could not be read.", inAdded: "“{0}” was added.",

    fairTitle: "How the Draw Works", fair1: "The result is decided before the wheel spins", fair2: "Random numbers come from the iPhone’s cryptographic generator", fair3: "Each item’s chance follows its odds", fair4: "How hard or which way you spin does not change the result", fair5: "Nothing about the draw is sent anywhere",

    payTitle: "Full Version", payLead: "“{0}” is part of the full version.", payLeadAll: "The full version adds these 5 things.", payHave: "You have the full version. Thank you.",
    pay1: "Up to 100 items on a wheel", pay2: "Keep up to 50 wheels", pay3: "Read the result aloud", pay4: "Auto-spin, one after another", pay5: "Send the list of results",
    payBuy: "Get Full Version {0}", payBuyNo: "Get Full Version", payOnce: "You pay once (not a subscription)", payFree: "Free covers 20 items and 3 wheels", payNoAds: "No ads", payBusy: "Please wait…",
    payPending: "Waiting for approval. The full version unlocks once it is approved.", payFailed: "The purchase did not go through. Please try again later.", payNothing: "No purchase was found.", payDone: "Full version unlocked.",
    payWeb: "The full version is in the iPhone and iPad app.", storeBtn: "View in the App Store",
    sayTest: "This is a voice test", testNote: "If you can’t hear it, check the iPhone volume and “Play in Silent Mode” above.",
    fail: "Could not load. Please reopen the app.",
  };
  return { ja, en };
});
