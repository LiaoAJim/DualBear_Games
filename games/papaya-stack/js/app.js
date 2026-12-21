import { DEFAULT_TOPICS } from "./topics.js?v=1.0.0";
var DIFFICULTY_LEVELS = {
  1: { speedMul: 0.38, missLimit: 34 },
  2: { speedMul: 0.65, missLimit: 26 },
  3: { speedMul: 1.00, missLimit: 20 },
  4: { speedMul: 1.55, missLimit: 16 },
  5: { speedMul: 2.30, missLimit: 13 }
};
var selectedDifficulty = 3;
// 主持人引導專區共用的四篇結語輪播卡片（規則彈窗與舊版說明彈窗同步使用）
var HOST_GUIDES = [
  "「今天的木瓜塔或許高低不同，但每一顆都是大家一起撐起來的。謝謝每一位願意接過手機、把專注與笑聲留在這裡的夥伴；不論塔疊了多高，這份一起屏息、一起歡呼的默契，已經穩穩地立在我們中間。」",
  "「還記得塔晃了一下時，全場一起憋住的那口氣嗎？那些驚呼與笑聲，就是今天最好的破冰成果。請大家把這份輕鬆帶回座位，也帶進往後的日子：遇到生活晃一下的時候，先笑一笑，再一起想辦法，就沒有過不去的難關。」",
  "「有人手穩、有人反應快，今天的塔教會我們：每個人的節奏都值得被欣賞。主持人可以邀請大家輪流說一句：『今天我最欣賞的是……』把掌聲送給身邊的人，也送給剛剛認真參與過的自己，讓這份肯定是今天最適合帶走的紀念。」",
  "「最後，願我們把今天累積的信任與歡笑打包帶走。下次相聚時，再一起疊一座更高的塔、再多認識彼此一點。祝福大家接下來的一週心裡平穩、腳步踏實，天天都有好心情，也期待很快再聽到這熟悉的笑聲！」"
];
// 話題卡出題方式：隨機抽取或依序輪流，並記住玩家的選擇
var TOPIC_MODE_KEY = "papayaStackTopicMode_v1";
var topicDrawMode = "random";
try {
  var savedTopicMode = localStorage.getItem(TOPIC_MODE_KEY);
  if (savedTopicMode === "random" || savedTopicMode === "sequential") topicDrawMode = savedTopicMode;
} catch (e) {}
var topicSeqIndex = {};
// 共用的 DOM 捷徑：需置於模組頂層，供主迴圈與後續各初始化 IIFE 使用
function $(id){ return document.getElementById(id); }
(function(){
"use strict";

/* ---------------- data ---------------- */
var CATEGORIES = [
{ id:"all", name:"全部混合", color:"#E07B39"},
{ id:"light", name:"輕鬆破冰", color:"#7BAE4F"},
{ id:"brain", name:"爆笑腦洞", color:"#9B7BC8"},
{ id:"life", name:"生活趣事", color:"#E8A13C"},
{ id:"soul", name:"靈魂深聊", color:"#5B8DB8"},
{ id:"task", name:"趣味任務", color:"#D95D7E"},
{ id:"bible", name:"團契聖經", color:"#8A6D4B"}
];

var CAT_NAME_TO_ID = {
  "輕鬆破冰": "light",
  "爆笑腦洞": "brain",
  "生活趣事": "life",
  "靈魂深聊": "soul",
  "趣味任務": "task",
  "團契聖經": "bible"
};

var BANK_STORAGE_KEY = "papayaStackBank_v1";
var bankItems = [];
var TOPICS = { light:[], brain:[], life:[], soul:[], task:[], bible:[] };

function loadBankItems(){
  try {
    var raw = localStorage.getItem(BANK_STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        bankItems = parsed;
        syncTopicsFromBank();
        return;
      }
    }
  } catch (e) {}
  bankItems = DEFAULT_TOPICS.map(function(t){
    return {
      id: t.id,
      catId: CAT_NAME_TO_ID[t.category] || "light",
      category: t.category,
      text: t.text,
      checked: true
    };
  });
  syncTopicsFromBank();
}

function saveBankItems(){
  try {
    localStorage.setItem(BANK_STORAGE_KEY, JSON.stringify(bankItems));
  } catch (e) {}
  syncTopicsFromBank();
}

function syncTopicsFromBank(){
  TOPICS = { light:[], brain:[], life:[], soul:[], task:[], bible:[] };
  bankItems.forEach(function(item){
    if (item.checked !== false && TOPICS[item.catId]) {
      TOPICS[item.catId].push(item.text);
    }
  });
  // 若某分類全部被取消勾選，fallback 使用該分類所有題目避免空陣列
  Object.keys(TOPICS).forEach(function(cid){
    if (TOPICS[cid].length === 0) {
      TOPICS[cid] = bankItems.filter(function(it){ return it.catId === cid; }).map(function(it){ return it.text; });
    }
  });
}

loadBankItems();

var _UNUSED_LEGACY_TOPICS = {
light: [
"分享一件這週讓你覺得最開心的小事。",
"你最喜歡的一道夜市小吃是什麼？為什麼？",
"如果明天突然多出一天假，你最想拿來做什麼？",
"最近一次讓你笑出聲的事情是什麼？",
"你手機裡最捨不得刪的一張照片，拍的是什麼？",
"早餐你最常吃什麼？有沒有固定組合？",
"分享一首你最近一直重複播放的歌。",
"你小時候最想當什麼？現在還想嗎？"
],
brain: [
"如果木瓜會說話，你覺得它第一句會抱怨什麼？",
"明天醒來變成北極熊，你第一件事做什麼？",
"如果一天多出一小時，你會拿來睡覺還是耍廢？",
"被外星人邀請上太空船，你先拍照還是先問有沒有吃的？",
"如果你的影子會自己行動，你會叫它幫你做什麼？",
"穿越到古代，你打算靠什麼賺第一桶金？",
"如果冰箱會說話，它最常對你說哪一句？",
"你的超能力只能選一個：讀心術還是瞬間移動？為什麼？"
],
life: [
"木瓜生病了，你會噴藥救它，還是砍掉重種？",
"下雨天擺攤紙箱都濕了，你會撐完今天還是收攤回家？",
"手機摔壞了，你會送修再撐，還是直接換新？",
"名店大排長龍，你會排到底，還是換一家吃？",
"衣櫃裡三年沒穿的衣服，你留著還是斷捨離？",
"鄰居送來一大袋菜，你會馬上煮來吃，還是分送給別人？",
"菜煮太鹹了，你會加水搶救，還是整鍋重煮？",
"假日早上，你會早起出門，還是睡到自然醒？"
],
soul: [
"計畫做到一半發現方向錯了，你會修補，還是砍掉重來？",
"人生最重要的是被愛，還是自由？為什麼？",
"失敗之後，你會先檢討自己，還是先休息再說？",
"錢跟時間，你現在更想要哪一個？",
"被誤解的時候，你會解釋清楚，還是讓時間證明？",
"你想被大家記得的是你的成就，還是你的溫暖？",
"感謝的話，你習慣當面說，還是放在心裡？",
"如果只剩一年，你會先陪家人，還是完成夢想？"
],
task: [
"用台語跟大家自我介紹一句話。",
"快速說出五種水果，一口氣說完不能卡。",
"模仿無尾熊的厭世臉，維持五秒讓大家拍照。",
"唱出你手機裡第一首歌的一句歌詞。",
"用三個詞形容你自己，馬上說。",
"學北極熊走路，從這裡走到門口再回來。",
"說一個冷笑話，沒人笑也要自己笑完。",
"閉眼單腳站十秒，大家一起幫你數。"
],
bible: [
"禱告的時候你比較像先感謝，還是先訴說需要？",
"團契聚會你最期待一起唱詩歌，還是一起分享生活？",
"遇到困難你會先禱告交託，還是先找弟兄姊妹聊？",
"讀聖經人物，你最想認識大衛還是路得？為什麼？",
"上帝的愛你最常是透過人感受到，還是透過大自然？",
"饒恕的功課，你覺得最難的是家人，還是自己？",
"分享信仰，你比較自然的方式是分享生活，還是邀請聚會？",
"今年你想為信仰做的一件事是什麼？"
]
};

/* quips only appear in the centered pause modal, so triggers stay sparse:
   tower topple (main), a near-miss / danger wobble, and height milestones */
var QUIPS = {
near: ["哇，差一點就歪出去！","塔晃了一下，全場倒抽一口氣。","驚險！北極熊扶得更用力了。"],
danger: ["塔晃成這樣還沒倒，北極熊汗都出來了。","再歪一點點就全倒了，下一位小心。"],
milestone: ["塔高 {n} 顆了，北極熊開始踮腳了。","疊到 {n} 顆！這塔比想像中還能撐。","{n} 顆了，木瓜們排隊排得很整齊。"],
topple: ["塔倒了！北極熊默默把木瓜撿回來。","轟——抽話題卡吧，這是命運。","沒關係，倒下的塔也是風景。先回答問題。"]
};

var PLAYER_COLORS = ["#E07B39","#7BAE4F","#5B8DB8","#D95D7E","#9B7BC8","#E8A13C","#4FA8A0","#C45F22","#6B8E4E","#8A6D4B"];
var DROPS_PER_PLAYER = 3;

/* ---------------- dom ---------------- */
var screenSetup = $("screen-setup"), screenGame = $("screen-game"), screenResults = $("screen-results");
var canvas = $("arena"), ctx = canvas.getContext("2d");
var overlayPass = $("overlay-pass"), modalQuip = $("modal-quip");
var btnDrop = $("btn-drop");

/* ---------------- setup state ---------------- */
var playerCount = 4;
var selectedCat = "all";

function renderSetup(){
if ($("player-num")) $("player-num").textContent = playerCount;
if ($("btn-minus")) $("btn-minus").disabled = playerCount <= 2;
if ($("btn-plus")) $("btn-plus").disabled = playerCount >= 10;
if ($("player-dots")) {
  var dots = "";
  for (var i=0;i<playerCount;i++) dots += '<span style="background:'+PLAYER_COLORS[i]+'"></span>';
  $("player-dots").innerHTML = dots;
}
if ($("start-note")) {
  $("start-note").textContent = playerCount + " 位玩家，每人疊 " + DROPS_PER_PLAYER + " 次，共 " +
  (playerCount*DROPS_PER_PLAYER) + " 次落果，約 3–5 分鐘。";
}
var selStart = $("selectStartCategory");
if (selStart) selStart.value = selectedCat;
}
function buildStartCategorySelect(){
  var sel = $("selectStartCategory");
  if (!sel) return;
  var total = bankItems.length;
  var html = "";
  CATEGORIES.forEach(function(c){
    var count = c.id === "all" ? total : bankItems.filter(function(it){ return it.catId === c.id; }).length;
    html += '<option value="'+c.id+'">'+c.name+' ('+count+' 題)</option>';
  });
  sel.innerHTML = html;
  sel.value = selectedCat;
  sel.addEventListener("change", function(){
    selectedCat = sel.value;
    renderSetup();
  });
}
buildStartCategorySelect();
if ($("btn-minus")) $("btn-minus").addEventListener("click", function(){ if(playerCount>2){playerCount--; renderSetup();}});
if ($("btn-plus")) $("btn-plus").addEventListener("click", function(){ if(playerCount<10){playerCount++; renderSetup();}});
renderSetup();

/* ---------------- game state ---------------- */
var G = null;
var usedTopics = {}; // per category, avoid repeats within a game

function pick(arr){ return arr[Math.floor(Math.random()*arr.length)];}

/* ---------------- sound (WebAudio beeps) ---------------- */
var soundOn = true, audioCtx = null;
var ICON_SOUND_ON = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.4 5.6a9 9 0 0 1 0 12.8"/></svg>';
var ICON_SOUND_OFF = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M16 9l6 6M22 9l-6 6"/></svg>';
function renderSoundBtn(){
var b = $("btn-sound");
b.innerHTML = soundOn? ICON_SOUND_ON: ICON_SOUND_OFF;
b.setAttribute("aria-pressed", soundOn? "true": "false");
b.setAttribute("aria-label", soundOn? "音效開，點按關閉": "音效關，點按開啟");
}
function ensureAudio(){
if (!audioCtx){
try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ audioCtx = null; }
}
if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
return audioCtx;
}
function tone(freq, dur, type, vol, delay, slideTo){
if (!soundOn) return;
var ac = ensureAudio(); if (!ac) return;
var t0 = ac.currentTime + (delay || 0);
var osc = ac.createOscillator(), gain = ac.createGain();
osc.type = type || "sine";
osc.frequency.setValueAtTime(freq, t0);
if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
gain.gain.setValueAtTime(vol || 0.12, t0);
gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
osc.connect(gain); gain.connect(ac.destination);
osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function sfx(name){
if (!soundOn) return;
if (name === "drop") tone(720, 0.22, "sine", 0.07, 0, 320);
else if (name === "land") tone(150, 0.16, "sine", 0.2, 0, 80);
else if (name === "perfect"){ tone(660,0.14,"triangle",0.13,0); tone(880,0.16,"triangle",0.13,0.09); tone(1320,0.2,"triangle",0.11,0.18); }
else if (name === "topple"){ tone(300,0.55,"sawtooth",0.08,0,70); tone(110,0.4,"sine",0.18,0.08,55); }
else if (name === "card"){ tone(523,0.14,"triangle",0.11,0); tone(784,0.18,"triangle",0.11,0.1); }
else if (name === "click") tone(540,0.07,"triangle",0.06,0);
}
$("btn-sound").addEventListener("click", function(){
soundOn = !soundOn;
renderSoundBtn();
if (soundOn) sfx("click");
});
renderSoundBtn();

function drawTopicFrom(cat){
var pool = TOPICS[cat.id];
if (topicDrawMode === "sequential") {
var idx = topicSeqIndex[cat.id] || 0;
if (idx >= pool.length) idx = 0;
var promptSeq = pool[idx];
topicSeqIndex[cat.id] = idx + 1;
return { cat: cat, prompt: promptSeq};
}
if (!usedTopics[cat.id]) usedTopics[cat.id] = [];
var avail = pool.filter(function(t){ return usedTopics[cat.id].indexOf(t) === -1;});
if (!avail.length){ usedTopics[cat.id] = []; avail = pool.slice();}
var prompt = pick(avail);
usedTopics[cat.id].push(prompt);
return { cat: cat, prompt: prompt};
}
function drawTopic(){
var poolCats = selectedCat === "all"
? CATEGORIES.filter(function(c){ return c.id!=="all";})
: CATEGORIES.filter(function(c){ return c.id===selectedCat;});
return drawTopicFrom(pick(poolCats));
}

function newPapayaType(){
var r = Math.random();
if (G && G.turnIndex > 0 && r < 0.18) return "moldy";
if (r < 0.52) return "green";
return "yellow";
}
var TYPE_INFO = {
yellow: { name:"黃木瓜", tip:"這次是黃木瓜，穩穩的。", w:84, h:54, imgH:67, speedAdd:0, wobbleMul:1, gravity:1500},
green: { name:"青木瓜", tip:"這次是青木瓜，輕一點、擺得快一點。", w:78, h:50, imgH:63, speedAdd:0.35, wobbleMul:0.85, gravity:1350},
moldy: { name:"發霉木瓜", tip:"發霉木瓜！特別重，落偏一點塔就大晃。", w:84, h:56, imgH:69, speedAdd:-0.15, wobbleMul:1.8, gravity:2100}
};

function startGame(){
usedTopics = {};
topicSeqIndex = {};
G = {
players: [],
turnIndex: 0,
totalTurns: playerCount * DROPS_PER_PLAYER,
happyTimer: 0,
tower: [], // layers {x, type, tilt}
instability: 0, // 0..100
record: 0,
phase: "pass", // pass | swing | drop | settle | topple | quip | card | done (quip/card = paused modal)
swingPhase: Math.random()*Math.PI*2,
papayaType: "yellow",
dropX: 0, dropY: 0, dropVy: 0,
falling: [], // toppling layers animation
particles: [],
settleTimer: 0,
toppleTimer: 0,
pendingCard: null,
pendingQuip: null, // sparse quip to show (paused) after a landing settles
pendingQuipText: "", // topple quip, shown merged with the topic card
frozenTime: null, // scene clock frozen while the quip modal is open
shake: 0
};
for (var i=0;i<playerCount;i++){
G.players.push({ n:i+1, attempts:0, success:0, topples:0, perfect:0, offsetSum:0});
}
screenSetup.hidden = true;
screenResults.hidden = true;
screenGame.hidden = false;
resizeCanvas();
beginTurn();
window.scrollTo(0,0);
}

function currentPlayer(){ return G.players[G.turnIndex % playerCount];}

function beginTurn(){
G.papayaType = newPapayaType();
G.phase = "pass";
btnDrop.disabled = true;
var p = currentPlayer();
var info = TYPE_INFO[G.papayaType];
$("pass-title").textContent = "輪到玩家 " + p.n;
$("pass-text").textContent = "把手機傳給玩家 " + p.n + "，其他人一起屏息盯著那顆木瓜。";
var tip = $("pass-tip");
tip.textContent = info.tip;
tip.className = "papaya-tip" + (G.papayaType==="moldy"? " moldy": "");
$("btn-ready").textContent = "我是玩家 " + p.n + "，開始擺盪";
modalQuip.hidden = true;
overlayPass.hidden = false;
updateHud();
}

function updateHud(){
var p = currentPlayer();
var badge = $("turn-badge");
badge.textContent = p.n;
badge.style.background = PLAYER_COLORS[p.n-1];
$("hud-turn").textContent = "輪到玩家 " + p.n;
$("hud-sub").textContent = "第 " + (G.turnIndex + 1) + " 顆木瓜";
$("stat-height").textContent = G.tower.length;
$("stat-record").textContent = G.record;
var fill = $("wobble-fill");
fill.style.width = Math.min(100, G.instability) + "%";
fill.style.background = G.instability < 40? "var(--green)": (G.instability < 75? "#E8A13C": "var(--red)");
$("wobble-label").textContent = G.instability < 25? "塔很穩": (G.instability < 55? "有點晃": (G.instability < 85? "晃得很厲害": "快倒了！"));
var tb = $("type-badge");
tb.textContent = TYPE_INFO[G.papayaType].name + (G.papayaType==="moldy"? "（特別晃）": "");
tb.className = "type-badge" + (G.papayaType==="moldy"? " moldy": "");
}

/* ---------------- geometry ---------------- */
var W = 0, H = 0;
function resizeCanvas(){
var rect = canvas.getBoundingClientRect();
if (!rect.width) return;
var dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = Math.round(rect.width * dpr);
canvas.height = Math.round(rect.height * dpr);
ctx.setTransform(dpr,0,0,dpr,0,0);
W = rect.width; H = rect.height;
}
window.addEventListener("resize", resizeCanvas);

var LAYER_H = 38;
function centerX(){ return W/2;}
function baseY(){ return H - 64;} // top of crate
function cameraShift(){
var extra = G? Math.max(0, G.tower.length - 7): 0;
return extra * LAYER_H;
}
function layerCenterY(i){ return baseY() + cameraShift() - LAYER_H*(i+0.5);}
function towerTopY(){ return baseY() + cameraShift() - LAYER_H * G.tower.length;}
function swingY(){ return 124; }
function swingAmplitude(){ return Math.min(W*0.33, 160);}
function swingSpeed(){
return 1.55 + G.tower.length*0.13 + TYPE_INFO[G.papayaType].speedAdd;
}
function swingX(){
return centerX() + Math.sin(G.swingPhase) * swingAmplitude();
}
function leanAngle(time){
if (!G ||!G.tower.length) return 0;
var sum = 0;
G.tower.forEach(function(l){ sum += l.x;});
var lean = Math.max(-0.14, Math.min(0.14, sum * 0.0011));
var sway = Math.sin(time*2.6) * (G.instability/100) * 0.045;
return lean + sway;
}

/* ---------------- actions ---------------- */
$("btn-start").addEventListener("click", function(){ ensureAudio(); startGame();});
$("btn-again").addEventListener("click", startGame);
$("btn-again-settings").addEventListener("click", function(){
screenResults.hidden = true; screenSetup.hidden = false; window.scrollTo(0,0);
});
$("btn-end").addEventListener("click", function(){ if (G) showResults();});

$("btn-ready").addEventListener("click", function(){
if (!G || G.phase!== "pass") return;
overlayPass.hidden = true;
G.phase = "swing";
btnDrop.disabled = false;
btnDrop.focus({ preventScroll:true});
});

function drop(){
if (!G || G.phase!== "swing") return;
G.phase = "drop";
btnDrop.disabled = true;
G.dropX = swingX();
G.dropY = swingY();
G.dropVy = 0;
sfx("drop");
}
btnDrop.addEventListener("click", drop);
canvas.addEventListener("pointerdown", function(e){ e.preventDefault(); drop();});

$("btn-quip-continue").addEventListener("click", function(){
if (!G || (G.phase!== "quip" && G.phase!== "card")) return;
modalQuip.hidden = true;
G.frozenTime = null;
advance();
});
$("btn-swap-topic").addEventListener("click", function(){
if (!G || G.phase!== "card" || !G.pendingCard) return;
// redraw within the same category, still avoiding repeats this game
G.pendingCard = drawTopicFrom(G.pendingCard.cat);
$("card-prompt").textContent = G.pendingCard.prompt;
sfx("click");
});

function advance(){
G.turnIndex++;
// 無限疊塔模式：不設回合上限，直到倒塔或手動結束
beginTurn();
}

function resolveLanding(){
var p = currentPlayer();
var info = TYPE_INFO[G.papayaType];
var prevX = G.tower.length? G.tower[G.tower.length-1].x: 0;
var relX = G.dropX - centerX();
var offset = relX - prevX;
var absOff = Math.abs(offset);
p.attempts++;
p.offsetSum += absOff;

var missLimit = (DIFFICULTY_LEVELS[selectedDifficulty] || DIFFICULTY_LEVELS[3]).missLimit;
if (absOff > missLimit){
// missed the tower entirely -> topples
startTopple(p, true);
return;
}

sfx("land");
G.tower.push({ x: relX, type: G.papayaType, tilt: offset * 0.0016});
p.success++;
if (G.tower.length > G.record) G.record = G.tower.length;

if (absOff <= 9){
p.perfect++;
G.instability = Math.max(0, G.instability - 14);
burst(centerX()+relX, towerTopY()+6);
sfx("perfect");
} else {
var add = Math.pow(absOff/missLimit, 2) * 52 * info.wobbleMul;
G.instability += add;
}
// sparse quip triggers only, shown paused after the landing settles —
// ordinary drops never interrupt play
G.pendingQuip = null;
if (G.instability < 100){
var h = G.tower.length;
if (h >= 5 && (h - 5) % 3 === 0){
G.pendingQuip = pick(QUIPS.milestone).replace("{n}", h);
} else if (absOff > 42){
G.pendingQuip = pick(QUIPS.near);
} else if (G.instability >= 85){
G.pendingQuip = pick(QUIPS.danger);
}
}
G.shake = Math.min(6, absOff * 0.08 * info.wobbleMul);
G.happyTimer = 0.9;
updateHud();

if (G.instability >= 100){
G.phase = "settle";
G.settleTimer = 0.55;
G.pendingTopple = p;
} else {
G.phase = "settle";
G.settleTimer = 0.8;
G.pendingTopple = null;
}
}

function startTopple(p, missed){
p.topples++;
sfx("topple");
G.pendingQuip = null;
G.pendingQuipText = pick(QUIPS.topple);
// convert tower (+ the dropped papaya if it landed) into falling pieces
G.falling = G.tower.map(function(l, i){
return {
x: centerX()+l.x, y: layerCenterY(i), type:l.type,
vx: (l.x >= 0? 1: -1) * (30 + Math.random()*70) + l.x*1.2,
vy: -40 - Math.random()*60,
rot: l.tilt, vr: (Math.random()-0.5)*5
};
});
if (missed){
G.falling.push({
x: G.dropX, y: towerTopY()-16, type: G.papayaType,
vx: (G.dropX >= centerX()? 90: -90), vy: -60, rot:0, vr:4
});
}
G.tower = [];
G.instability = 0;
G.shake = 8;
G.phase = "topple";
G.toppleTimer = 1.05;
G.pendingCard = drawTopic();
updateHud();
}

/* centered quip modal: opening it pauses the game (swing/drop/wobble frozen
   via phase + frozenTime) until the player taps continue */
function openQuipModal(quipText, withTopic){
$("quip-text").textContent = quipText;
$("quip-topic").hidden = !withTopic;
$("btn-swap-topic").hidden = !withTopic;
G.frozenTime = performance.now()/1000;
modalQuip.hidden = false;
$("btn-quip-continue").focus({ preventScroll:true});
}
function showQuip(){
G.phase = "quip";
$("btn-quip-continue").textContent = "繼續！";
openQuipModal(G.pendingQuip, false);
G.pendingQuip = null;
sfx("card");
}
/* topple: quip + topic card merged into ONE modal */
function showCard(){
var p = currentPlayer();
var card = G.pendingCard;
$("card-cat").textContent = card.cat.name;
$("card-who").textContent = "玩家 " + p.n;
$("card-prompt").textContent = card.prompt;
$("btn-quip-continue").textContent = "講完了，繼續！";
G.phase = "card";
openQuipModal(G.pendingQuipText, true);
sfx("card");
}

function burst(x, y){
for (var i=0;i<16;i++){
G.particles.push({
x:x, y:y,
vx:(Math.random()-0.5)*220, vy:-60-Math.random()*160,
life:0.7+Math.random()*0.4, t:0,
color: pick(["#F2B33D","#7BAE4F","#E07B39","#F6C65C"])
});
}
}

/* ---------------- results ---------------- */
function showResults(){
G.phase = "done";
overlayPass.hidden = true;
modalQuip.hidden = true;
G.frozenTime = null;
screenGame.hidden = true;
screenResults.hidden = false;
window.scrollTo(0,0);

var played = G.players.filter(function(p){ return p.attempts > 0;});
var steadiest = null, mostTopples = null;
played.forEach(function(p){
var avg = p.offsetSum / p.attempts;
if (!steadiest || avg < steadiest.avg || (Math.abs(avg-steadiest.avg)<0.01 && p.perfect > steadiest.p.perfect)){
steadiest = { p:p, avg:avg};
}
if (!mostTopples || p.topples > mostTopples.topples) mostTopples = p;
});

$("results-sub").textContent = playerCount + " 位玩家，一共疊了 " +
G.players.reduce(function(s,p){return s+p.attempts;},0) + " 次，塔倒了 " +
G.players.reduce(function(s,p){return s+p.topples;},0) + " 次。";

var awards = "";
awards += awardHtml("#E8A13C", "最高<br>塔高", G.record + " 顆木瓜",
G.record >= 10? "這塔高得北極熊都要踮腳了。": (G.record >= 6? "疊得不錯，下次挑戰更高。": "塔還在長大，再來一局會更高。"));
if (steadiest){
awards += awardHtml(PLAYER_COLORS[steadiest.p.n-1], "手最穩", "玩家 " + steadiest.p.n,
"平均偏差 " + Math.round(steadiest.avg) + "，完美落點 " + steadiest.p.perfect + " 次。");
}
if (mostTopples && mostTopples.topples > 0){
awards += awardHtml(PLAYER_COLORS[mostTopples.n-1], "話題<br>擔當", "玩家 " + mostTopples.n,
"弄倒 " + mostTopples.topples + " 次，回答了最多話題卡，全場謝謝你。");
} else if (played.length){
awards += awardHtml("#7BAE4F", "全員<br>穩住", "一次都沒倒",
"這座塔從頭站到尾，太厲害了。");
}
$("awards").innerHTML = awards;

$("score-body").innerHTML = G.players.map(function(p){
var avg = p.attempts? Math.round(p.offsetSum/p.attempts): "—";
return "<tr><td><span class='pname'><span class='dot' style='background:"+PLAYER_COLORS[p.n-1]+"'></span>玩家 "+p.n+"</span></td>" +
"<td>"+p.success+"</td><td>"+p.topples+"</td><td>"+p.perfect+"</td><td>"+avg+"</td></tr>";
}).join("");
}
function awardHtml(color, medal, value, sub){
return '<div class="award"><div class="medal" style="background:'+color+'">'+medal+'</div>' +
'<div><div class="a-value">'+value+'</div><div class="a-sub">'+sub+'</div></div></div>';
}

/* ---------------- drawing ---------------- */
/* ---------------- external art (assets/ SVG files) ----------------
   Art is NOT hardcoded here: replace a same-named file under assets/ and the
   game picks it up with no code change. Display slots auto-fit any source
   size: characters/props contain (whole image, bottom-anchored where noted),
   backgrounds cover (fill + center crop). */
var ART = {};
(function loadArt(){
var files = {
bg: "assets/純背景.svg",
vine: "assets/藤蔓.svg",
ground: "assets/底部綠色草坡地面.svg",
branch: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgOTAiIHdpZHRoPSI2MDAiIGhlaWdodD0iOTAiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIHNsaWNlIj4KICA8IS0tIOaoueaene+8iOmBiuaIsueVq+mdouS4iue3o++8jOacqOeTnOW+numAmeijoeWeguS4i++8ie+8muaPm+WcluaZguimhuiTi+atpOaqlOWNs+WPr++8jOS7pSBjb3ZlciDnva7kuK3loavmu7/kuIrnt6Pmqavmop3jgIHoh6rli5Xoo4HliIfjgIIKICAgICAgIOW7uuitsOaWsOWclueUqOWvrOaJgeavlOS+i++8iOe0hCA2MDA6OTDvvInvvIzmnp3mop3ntITlnKjlnJbpq5ggMi8zIOiZleOAgiAtLT4KICA8cGF0aCBkPSJNLTEwIDYyIFEzMDAgNzggNjEwIDU4IiBmaWxsPSJub25lIiBzdHJva2U9IiM1QzNEMjQiIHN0cm9rZS13aWR0aD0iMTEiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogIDxnIGZpbGw9IiMzRjZCMkUiPgogICAgPGVsbGlwc2UgY3g9IjQwIiBjeT0iNTYiIHJ4PSIxNSIgcnk9IjciIHRyYW5zZm9ybT0icm90YXRlKDM0IDQwIDU2KSIvPgogICAgPGVsbGlwc2UgY3g9IjExMCIgY3k9IjY2IiByeD0iMTUiIHJ5PSI3IiB0cmFuc2Zvcm09InJvdGF0ZSgzNCAxMTAgNjYpIi8+CiAgICA8ZWxsaXBzZSBjeD0iNDkwIiBjeT0iNjQiIHJ4PSIxNSIgcnk9IjciIHRyYW5zZm9ybT0icm90YXRlKDM0IDQ5MCA2NCkiLz4KICAgIDxlbGxpcHNlIGN4PSI1NTgiIGN5PSI1NCIgcng9IjE1IiByeT0iNyIgdHJhbnNmb3JtPSJyb3RhdGUoMzQgNTU4IDU0KSIvPgogICAgPGVsbGlwc2UgY3g9IjIzMCIgY3k9IjcwIiByeD0iMTUiIHJ5PSI3IiB0cmFuc2Zvcm09InJvdGF0ZSgzNCAyMzAgNzApIi8+CiAgICA8ZWxsaXBzZSBjeD0iMzc2IiBjeT0iNjgiIHJ4PSIxNSIgcnk9IjciIHRyYW5zZm9ybT0icm90YXRlKDM0IDM3NiA2OCkiLz4KICA8L2c+Cjwvc3ZnPgo=",
crate: "assets/basket.svg",
bear: "assets/北極熊_扶.svg",
bearAlarmed: "assets/北極熊_嚇.svg",
bearHappy: "assets/北極熊_歡.svg",
koala: "assets/無尾熊_扶.svg",
koalaAlarmed: "assets/無尾熊_嚇.svg",
koalaHappy: "assets/無尾熊_歡.svg",
yellow: "assets/papaya-yellow.svg",
green: "assets/papaya-green.svg",
moldy: "assets/papaya-moldy.svg"
};
Object.keys(files).forEach(function(k){
var img = new Image();
img.src = files[k];
ART[k] = img;
});
})();
function artReady(img){ return img && img.complete && img.naturalWidth > 0; }
// contain: whole image inside the slot, centered horizontally, bottom-anchored
function drawContainBottom(img, cx, bottom, boxW, boxH){
if (!artReady(img)) return;
var scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
ctx.drawImage(img, cx - w/2, bottom - h, w, h);
}
// contain: whole image inside the slot, centered
function drawContain(img, cx, cy, boxW, boxH){
drawContainBottom(img, cx, cy + boxH/2, boxW, boxH);
}
// cover: fill the slot, center-crop the overflow
function drawCover(img, x, y, boxW, boxH){
if (!artReady(img)) return;
var scale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight);
var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
ctx.drawImage(img, x + (boxW - w)/2, y + (boxH - h)/2, w, h);
}

function drawPapaya(x, y, type, rot, scale){
var info = TYPE_INFO[type];
var sc = scale || 1;
ctx.save();
ctx.translate(x, y);
ctx.rotate(rot || 0);
// slot center sits half a stem above the papaya center, matching the art files
drawContain(ART[type], 0, -6.5 * sc, info.w * sc, info.imgH * sc);
ctx.restore();
}

function drawBear(x, y, alarmed, happy, time){
var bob = Math.sin(time*2)*1.5;
var img = alarmed ? ART.bearAlarmed : (happy ? ART.bearHappy : ART.bear);
drawContainBottom(img, x - 6, y + 70 + bob, 115, 110);
}
function drawKoala(x, y, alarmed, happy, time){
var bob = Math.sin(time*2 + 1.2)*1.5;
var img = alarmed ? ART.koalaAlarmed : (happy ? ART.koalaHappy : ART.koala);
ctx.save();
ctx.translate(x + 6, 0);
ctx.scale(-1, 1);
drawContainBottom(img, 0, y + 70 + bob, 115, 110);
ctx.restore();
}
function drawScene(time){
if (!W ||!H) return;
ctx.clearRect(0, 0, W, H);
ctx.save();
if (G && G.shake > 0.2){
ctx.translate((Math.random()-0.5)*G.shake, (Math.random()-0.5)*G.shake*0.6);
}
// background art (data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgNTAwIiB3aWR0aD0iNjAwIiBoZWlnaHQ9IjUwMCIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgc2xpY2UiPgogIDwhLS0g6YGK5oiy5aC05pmv6IOM5pmv77yI5aSc56m65p6c5ZyS77yJ77ya5o+b5ZyW5pmC6KaG6JOL5q2k5qqU5Y2z5Y+v77yM6YGK5oiy5pyD5LulIGNvdmVyIOe9ruS4reWhq+a7v+eVq+mdouOAgeiHquWLleijgeWIh+OAggogICAgICAg5bu66K2w5paw5ZyW55So5qmr5byP77yI57SEIDY6NSDmiJbmm7Tlr6zvvInvvIzph43opoHlhYPntKDpgb/plovlt6blj7Ppgornt6PvvIzmiYvmqZ/kuIrmnIPoo4HmjonlhanlgbTjgIIgLS0+CiAgPGRlZnM+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9InNreSIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiMwRDE3MzAiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIuNjUiIHN0b3AtY29sb3I9IiMxMDFFM0QiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTYyNjRBIi8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogIDwvZGVmcz4KICA8cmVjdCB4PSIwIiB5PSIwIiB3aWR0aD0iNjAwIiBoZWlnaHQ9IjUwMCIgZmlsbD0idXJsKCNza3kpIi8+CiAgPGcgZmlsbD0iIzk0QjJFOCIgb3BhY2l0eT0iLjIiPgogICAgPGNpcmNsZSBjeD0iMTIyIiBjeT0iMTYyIiByPSIxNSIvPjxjaXJjbGUgY3g9IjE1MCIgY3k9IjE1NCIgcj0iMTUiLz48Y2lyY2xlIGN4PSI5OCIgY3k9IjE1NCIgcj0iMTUiLz4KICAgIDxjaXJjbGUgY3g9IjQ4NCIgY3k9IjE3MiIgcj0iMTUiLz48Y2lyY2xlIGN4PSI0NTYiIGN5PSIxNjQiIHI9IjE1Ii8+CiAgPC9nPgogIDxnIGZpbGw9IiNFMkVFRkYiIG9wYWNpdHk9Ii43NSI+CiAgICA8Y2lyY2xlIGN4PSIxMDYiIGN5PSI5NiIgcj0iMS44Ii8+PGNpcmNsZSBjeD0iMTYyIiBjeT0iNzQiIHI9IjEuOCIvPjxjaXJjbGUgY3g9IjQ3MiIgY3k9Ijg4IiByPSIxLjgiLz4KICAgIDxjaXJjbGUgY3g9IjQxMCIgY3k9IjEyMCIgcj0iMS44Ii8+PGNpcmNsZSBjeD0iMTM0IiBjeT0iMjEwIiByPSIxLjgiLz48Y2lyY2xlIGN4PSI0OTQiIGN5PSIyMjYiIHI9IjEuOCIvPgogICAgPGNpcmNsZSBjeD0iMjMwIiBjeT0iODQiIHI9IjEuOCIvPjxjaXJjbGUgY3g9IjM4MiIgY3k9IjcwIiByPSIxLjgiLz4KICA8L2c+CiAgPGNpcmNsZSBjeD0iNDc4IiBjeT0iMTE4IiByPSIxNyIgZmlsbD0iI0ZBRTZBQSIgb3BhY2l0eT0iLjkiLz4KICA8Y2lyY2xlIGN4PSI0ODYiIGN5PSIxMTIiIHI9IjE0IiBmaWxsPSIjMTAxRTNEIi8+CiAgPGVsbGlwc2UgY3g9IjExMiIgY3k9IjUzMCIgcng9IjMzMCIgcnk9IjEyMCIgZmlsbD0iIzE0MjY0QSIvPgogIDxlbGxpcHNlIGN4PSI1MTIiIGN5PSI1NDAiIHJ4PSIzMDAiIHJ5PSIxMTAiIGZpbGw9IiMxODJDNTQiLz4KICA8cmVjdCB4PSIwIiB5PSI0NzQiIHdpZHRoPSI2MDAiIGhlaWdodD0iMjYiIGZpbGw9IiMxRDNBMzQiLz4KPC9zdmc+Cg==), cover + centered
ctx.fillStyle = "#0D1730"; ctx.fillRect(-10,-10,W+20,H+20);
drawCover(ART.bg, 0, 0, W, H);

var cam = cameraShift();
var cx = centerX(), by = baseY() + cam;

// 底部草坡地面跟著鏡頭移動（疊高時自然往下退去）
if (artReady(ART.ground)) {
  var gh = W * (ART.ground.naturalHeight / ART.ground.naturalWidth);
  ctx.drawImage(ART.ground, 0, H - gh + cam, W, gh);
}

// 頂部藤蔓固定在畫布最上方
if (artReady(ART.vine)) {
  var vh = W * (ART.vine.naturalHeight / ART.vine.naturalWidth);
  ctx.drawImage(ART.vine, 0, 0, W, vh);
}

var alarmed = G && (G.instability >= 70 || G.phase === "topple");
var happy = G && G.happyTimer > 0;

// 雙熊固定於畫布左右下角（不隨鏡頭移出畫面），持續展現扶／嚇／歡表情
drawKoala(Math.max(56, cx-118), baseY()-24, alarmed, happy, time);
drawBear(Math.min(W-56, cx+118), baseY()-24, alarmed, happy, time);

// crate prop (data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9Ii03OCAwIDE1NiA0NiIgd2lkdGg9IjE1NiIgaGVpZ2h0PSI0NiI+CiAgPCEtLSDmnKjnrrHvvIjloZTnmoTlupXluqfvvInvvJrmj5vlnJbmmYLopobok4vmraTmqpTljbPlj6/vvIzoh6rli5XnuK7mlL7loZ7lhaXpoa/npLrmoYbvvIjlrozmlbTpoa/npLrjgIHkuI3oo4HliIfvvInjgIIKICAgICAgIOW7uuitsOaWsOWclueUqOWvrOaJgeavlOS+i++8iOe0hCAxNTY6NDbvvInvvIzkuIrnt6PlubPlnaborpPmnKjnk5zloZTnq5nlnKjkuIrpnaLjgIIgLS0+CiAgPHBhdGggZD0iTS03OCAwIEw3OCAwIEw2NiA0NiBMLTY2IDQ2IFoiIGZpbGw9IiNDOThCNTQiIHN0cm9rZT0iIzRBMzIyNiIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+CiAgPGcgc3Ryb2tlPSIjNEEzMjI2IiBzdHJva2Utd2lkdGg9IjIuNSIgb3BhY2l0eT0iLjQiPgogICAgPHBhdGggZD0iTS03NCAxNSBMNzQgMTUgTS03MCAzMSBMNzAgMzEiLz4KICAgIDxwYXRoIGQ9Ik0tMjYgMSBMLTIyIDQ1IE0yNiAxIEwyMiA0NSIvPgogIDwvZz4KPC9zdmc+Cg==), contain in its slot
drawContainBottom(ART.crate, cx, by + 52, 220, 120);

if (G){
// tower layers, leaning around crate top
var lean = leanAngle(time);
ctx.save();
ctx.translate(cx, by);
ctx.rotate(lean);
ctx.translate(-cx, -by);
G.tower.forEach(function(l, i){
drawPapaya(cx + l.x, layerCenterY(i), l.type, l.tilt, 1);
});
ctx.restore();

// falling pieces
G.falling.forEach(function(f){ drawPapaya(f.x, f.y, f.type, f.rot, 1);});

// swinging / dropping papaya
if (G.phase === "pass" || G.phase === "swing"){
var sx = swingX(), sy = swingY();
// vine from branch
ctx.beginPath();
ctx.moveTo(cx, 66);
ctx.quadraticCurveTo(cx + (sx-cx)*0.4, 86, sx, sy - TYPE_INFO[G.papayaType].h/2 - 6);
ctx.strokeStyle = "#5C8A38"; ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.stroke();
// faint drop guide
if (G.phase === "swing"){
ctx.save();
ctx.setLineDash([3, 8]);
ctx.beginPath();
ctx.moveTo(sx, sy + 26);
ctx.lineTo(sx, Math.max(sy+30, towerTopY()-4));
ctx.strokeStyle = "rgba(74, 50, 38, 0.45)"; ctx.lineWidth = 2.5; ctx.stroke();
ctx.restore();
}
drawPapaya(sx, sy, G.papayaType, Math.cos(G.swingPhase)*0.14, 1);
} else if (G.phase === "drop"){
drawPapaya(G.dropX, G.dropY, G.papayaType, 0, 1);
}

// particles
G.particles.forEach(function(pt){
ctx.globalAlpha = Math.max(0, 1 - pt.t/pt.life);
ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI*2);
ctx.fillStyle = pt.color; ctx.fill();
});
ctx.globalAlpha = 1;
}

// branch prop (data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2MDAgOTAiIHdpZHRoPSI2MDAiIGhlaWdodD0iOTAiIHByZXNlcnZlQXNwZWN0UmF0aW89InhNaWRZTWlkIHNsaWNlIj4KICA8IS0tIOaoueaene+8iOmBiuaIsueVq+mdouS4iue3o++8jOacqOeTnOW+numAmeijoeWeguS4i++8ie+8muaPm+WcluaZguimhuiTi+atpOaqlOWNs+WPr++8jOS7pSBjb3ZlciDnva7kuK3loavmu7/kuIrnt6Pmqavmop3jgIHoh6rli5Xoo4HliIfjgIIKICAgICAgIOW7uuitsOaWsOWclueUqOWvrOaJgeavlOS+i++8iOe0hCA2MDA6OTDvvInvvIzmnp3mop3ntITlnKjlnJbpq5ggMi8zIOiZleOAgiAtLT4KICA8cGF0aCBkPSJNLTEwIDYyIFEzMDAgNzggNjEwIDU4IiBmaWxsPSJub25lIiBzdHJva2U9IiM1QzNEMjQiIHN0cm9rZS13aWR0aD0iMTEiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPgogIDxnIGZpbGw9IiMzRjZCMkUiPgogICAgPGVsbGlwc2UgY3g9IjQwIiBjeT0iNTYiIHJ4PSIxNSIgcnk9IjciIHRyYW5zZm9ybT0icm90YXRlKDM0IDQwIDU2KSIvPgogICAgPGVsbGlwc2UgY3g9IjExMCIgY3k9IjY2IiByeD0iMTUiIHJ5PSI3IiB0cmFuc2Zvcm09InJvdGF0ZSgzNCAxMTAgNjYpIi8+CiAgICA8ZWxsaXBzZSBjeD0iNDkwIiBjeT0iNjQiIHJ4PSIxNSIgcnk9IjciIHRyYW5zZm9ybT0icm90YXRlKDM0IDQ5MCA2NCkiLz4KICAgIDxlbGxpcHNlIGN4PSI1NTgiIGN5PSI1NCIgcng9IjE1IiByeT0iNyIgdHJhbnNmb3JtPSJyb3RhdGUoMzQgNTU4IDU0KSIvPgogICAgPGVsbGlwc2UgY3g9IjIzMCIgY3k9IjcwIiByeD0iMTUiIHJ5PSI3IiB0cmFuc2Zvcm09InJvdGF0ZSgzNCAyMzAgNzApIi8+CiAgICA8ZWxsaXBzZSBjeD0iMzc2IiBjeT0iNjgiIHJ4PSIxNSIgcnk9IjciIHRyYW5zZm9ybT0icm90YXRlKDM0IDM3NiA2OCkiLz4KICA8L2c+Cjwvc3ZnPgo=) across the top, cover + centered
drawCover(ART.branch, 0, 0, W, 92);
ctx.restore();
}

/* ---------------- top bar modals: 題庫 / 規則 ---------------- */
var bankFilter = "all";
function updateBankCheckedCount(){
  var checkedN = bankItems.filter(function(it){ return it.checked !== false; }).length;
  if ($("bankCheckedCount")) $("bankCheckedCount").textContent = checkedN;
  if ($("bank-count")) $("bank-count").textContent = "（共 " + bankItems.length + " 題）";
}
function renderBank(){
  var selFilter = $("selectCategoryFilter");
  if (selFilter && selFilter.options.length === 0) {
    var fh = "";
    CATEGORIES.forEach(function(c){
      var n = c.id === "all" ? bankItems.length : bankItems.filter(function(it){ return it.catId === c.id; }).length;
      fh += '<option value="'+c.id+'">'+c.name+' ('+n+' 題)</option>';
    });
    selFilter.innerHTML = fh;
    selFilter.value = bankFilter;
    selFilter.addEventListener("change", function(){
      bankFilter = selFilter.value;
      renderBank();
    });
  }
  updateBankCheckedCount();
  var show = bankFilter === "all" ? bankItems : bankItems.filter(function(it){ return it.catId === bankFilter; });
  $("bank-list").innerHTML = show.map(function(it, idx){
    return '<tr>' +
      '<td class="col-idx">'+(idx+1)+'</td>' +
      '<td class="col-chk"><input type="checkbox" data-id="'+it.id+'" '+(it.checked!==false?'checked':'')+'></td>' +
      '<td class="col-cat">'+it.category+'</td>' +
      '<td>'+it.text+'</td>' +
      '<td class="col-op"><button type="button" class="btn-del-topic" data-del="'+it.id+'" title="刪除">🗑️</button></td>' +
    '</tr>';
  }).join("");
}

if ($("bank-list")) {
  $("bank-list").addEventListener("change", function(e){
    var chk = e.target;
    if (chk && chk.matches('input[type="checkbox"][data-id]')) {
      var id = chk.getAttribute("data-id");
      var item = bankItems.find(function(it){ return it.id === id; });
      if (item) {
        item.checked = chk.checked;
        saveBankItems();
        updateBankCheckedCount();
      }
    }
  });
  $("bank-list").addEventListener("click", function(e){
    var btn = e.target.closest("[data-del]");
    if (btn) {
      var id = btn.getAttribute("data-del");
      bankItems = bankItems.filter(function(it){ return it.id !== id; });
      saveBankItems();
      if ($("selectCategoryFilter")) $("selectCategoryFilter").innerHTML = "";
      renderBank();
      buildStartCategorySelect();
    }
  });
}

if ($("btnCheckAll")) $("btnCheckAll").addEventListener("click", function(){
  bankItems.forEach(function(it){ if (bankFilter === "all" || it.catId === bankFilter) it.checked = true; });
  saveBankItems();
  renderBank();
});
if ($("btnUncheckAll")) $("btnUncheckAll").addEventListener("click", function(){
  bankItems.forEach(function(it){ if (bankFilter === "all" || it.catId === bankFilter) it.checked = false; });
  saveBankItems();
  renderBank();
});
if ($("btnResetBank")) $("btnResetBank").addEventListener("click", function(){
  localStorage.removeItem(BANK_STORAGE_KEY);
  loadBankItems();
  if ($("selectCategoryFilter")) $("selectCategoryFilter").innerHTML = "";
  renderBank();
  buildStartCategorySelect();
});
if ($("btnToggleAdd")) $("btnToggleAdd").addEventListener("click", function(){
  $("panelAddTopic").hidden = !$("panelAddTopic").hidden;
  if (!$("panelAddTopic").hidden) $("panelIOTopic").hidden = true;
});
if ($("btnToggleIO")) $("btnToggleIO").addEventListener("click", function(){
  $("panelIOTopic").hidden = !$("panelIOTopic").hidden;
  if (!$("panelIOTopic").hidden) $("panelAddTopic").hidden = true;
});
if ($("btnAddTopic")) $("btnAddTopic").addEventListener("click", function(){
  var catName = $("newTopicCategory").value;
  var txt = ($("newTopicInput").value || "").trim();
  if (!txt) return;
  bankItems.unshift({
    id: "custom_" + Date.now(),
    catId: CAT_NAME_TO_ID[catName] || "light",
    category: catName,
    text: txt,
    checked: true
  });
  $("newTopicInput").value = "";
  saveBankItems();
  if ($("selectCategoryFilter")) $("selectCategoryFilter").innerHTML = "";
  renderBank();
  buildStartCategorySelect();
});
if ($("btnChooseTxt")) $("btnChooseTxt").addEventListener("click", function(){
  if ($("ioFileInput")) $("ioFileInput").click();
});
if ($("ioFileInput")) $("ioFileInput").addEventListener("change", function(e){
  var file = e.target.files && e.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function(ev){
    var raw = String(ev.target.result || "").trim();
    if (!raw) return;
    var lines = raw.split(/\r?\n/).map(function(l){ return l.trim(); }).filter(Boolean);
    if (lines.length === 0) return;
    bankItems = lines.map(function(line, idx){
      var parts = line.split("|");
      var catName = parts.length > 1 ? parts[0].trim() : "輕鬆破冰";
      var text = parts.length > 1 ? parts.slice(1).join("|").trim() : line;
      if (!CAT_NAME_TO_ID[catName]) catName = "輕鬆破冰";
      return {
        id: "imp_" + Date.now() + "_" + idx,
        catId: CAT_NAME_TO_ID[catName],
        category: catName,
        text: text,
        checked: true
      };
    });
    saveBankItems();
    if ($("selectCategoryFilter")) $("selectCategoryFilter").innerHTML = "";
    renderBank();
    buildStartCategorySelect();
  };
  reader.readAsText(file, "utf-8");
  e.target.value = "";
});
if ($("btnExportBank")) $("btnExportBank").addEventListener("click", function(){
  var txt = bankItems.map(function(it){
    return it.category + "|" + it.text;
  }).join("\n");
  var blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "木瓜疊疊塔_題庫.txt";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
});
var lastFocus = null;
function openModal(id){
lastFocus = document.activeElement;
if (id === "modal-bank") renderBank();
$(id).hidden = false;
var closeBtn = $(id).querySelector("[data-close]");
if (closeBtn) closeBtn.focus();
}
function closeModal(el){
el.hidden = true;
if (lastFocus && lastFocus.focus) lastFocus.focus();
}
$("btn-bank").addEventListener("click", function(){ openModal("modal-bank");});
$("btn-rules").addEventListener("click", function(){ openModal("modal-rules");});
["modal-bank","modal-rules"].forEach(function(id){
var el = $(id);
el.addEventListener("click", function(e){ if (e.target === el) closeModal(el);});
el.querySelector("[data-close]").addEventListener("click", function(){ closeModal(el);});
});
document.addEventListener("keydown", function(e){
if (e.key !== "Escape") return;
["modal-bank","modal-rules"].forEach(function(id){
if (!$(id).hidden) closeModal($(id));
});
});

/* ---------------- main loop ---------------- */
var lastTs = 0;
function frame(ts){
requestAnimationFrame(frame);
var dt = Math.min(0.05, (ts - lastTs)/1000 || 0.016);
lastTs = ts;
if (!G || screenGame.hidden) return;
var paused = G.phase === "quip" || G.phase === "card";
var time = paused && G.frozenTime!= null? G.frozenTime: ts/1000;

if (!paused && G.shake > 0) G.shake = Math.max(0, G.shake - dt*26);
if (!paused && G.happyTimer > 0) G.happyTimer = Math.max(0, G.happyTimer - dt);

if (G.phase === "pass" || G.phase === "swing"){
var isTouch = (navigator.maxTouchPoints || 0) > 0;
var diffMul = (DIFFICULTY_LEVELS[selectedDifficulty] || DIFFICULTY_LEVELS[3]).speedMul;
var widthScale = Math.max(0.50, Math.min(0.58, W / 640)) * (isTouch ? 0.85 : 1.0) * diffMul;
G.swingPhase += dt * swingSpeed() * widthScale * (G.phase === "pass"? 0.55: 1);
} else if (G.phase === "drop"){
var info = TYPE_INFO[G.papayaType];
G.dropVy += info.gravity * dt;
G.dropY += G.dropVy * dt;
var targetY = towerTopY() - info.h/2 + 8;
if (G.dropY >= targetY){
G.dropY = targetY;
resolveLanding();
}
} else if (G.phase === "settle"){
G.settleTimer -= dt;
if (G.settleTimer <= 0){
if (G.pendingTopple){
var p = G.pendingTopple; G.pendingTopple = null;
// landed but wobbled over: whole tower (incl. this papaya) falls
startTopple(p, false);
} else if (G.pendingQuip){
showQuip(); // pauses here; continue advances to the next turn
} else {
advance();
}
}
} else if (G.phase === "topple"){
G.falling.forEach(function(f){
f.vy += 1500*dt; f.x += f.vx*dt; f.y += f.vy*dt; f.rot += f.vr*dt;
var floor = H - 34;
if (f.y > floor){ f.y = floor; f.vy *= -0.32; f.vx *= 0.7; f.vr *= 0.6;}
});
G.toppleTimer -= dt;
if (G.toppleTimer <= 0) showCard();
}

if (G.phase!== "topple" && G.falling.length && G.phase!== "card"){
G.falling = [];
}
if (!paused) G.particles = G.particles.filter(function(pt){
pt.t += dt; pt.x += pt.vx*dt; pt.y += pt.vy*dt; pt.vy += 420*dt;
return pt.t < pt.life;
});

drawScene(time);
}
requestAnimationFrame(frame);

// DualBear Games 黃金四要素說明彈窗與主持人引導輪播
(() => {
  const modal = document.getElementById('modalHelp');
  const openBtn = document.getElementById('btnOpenHelp');
  const closeBtn = document.getElementById('btnCloseHelp');
  const guideText = document.getElementById('guideCardText');
  const guidePage = document.getElementById('guidePage');
  const prevBtn = document.getElementById('btnGuidePrev');
  const nextBtn = document.getElementById('btnGuideNext');
  const guides = HOST_GUIDES;
  let idx = 0;
  const renderGuide = () => {
    if (guideText) guideText.textContent = guides[idx];
    if (guidePage) guidePage.textContent = `${idx + 1} / ${guides.length}`;
  };
  if (openBtn && modal) openBtn.addEventListener('click', () => { modal.hidden = false; renderGuide(); });
  if (closeBtn && modal) closeBtn.addEventListener('click', () => { modal.hidden = true; });
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
  if (prevBtn) prevBtn.addEventListener('click', () => { idx = (idx - 1 + guides.length) % guides.length; renderGuide(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { idx = (idx + 1) % guides.length; renderGuide(); });
})();

// 左上角「回大廳」於遊戲進行中改為「退出」
(function initTopHomeToggle(){
  var homeBtn = $("btn-home");
  if (!homeBtn) return;
  var homeIcon = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  function syncHomeBtn(){
    var inGame = !$("screen-game").hidden;
    homeBtn.innerHTML = homeIcon + (inGame ? "退出" : "回大廳");
    homeBtn.setAttribute("aria-label", inGame ? "退出本局回到主畫面" : "回遊戲大廳");
  }
  homeBtn.addEventListener("click", function(e){
    if (!$("screen-game").hidden) {
      e.preventDefault();
      if (G && G.raf) cancelAnimationFrame(G.raf);
      G = null;
      $("screen-game").hidden = true;
      $("screen-results").hidden = true;
      $("screen-setup").hidden = false;
      syncHomeBtn();
    }
  });
  var obs = new MutationObserver(syncHomeBtn);
  obs.observe($("screen-game"), { attributes: true, attributeFilter: ["hidden"] });
  syncHomeBtn();
})();

// 頂部人數下拉選單同步
(function initPlayerCountSelect(){
  var sel = $("selectPlayerCount");
  if (!sel) return;
  sel.value = String(playerCount);
  sel.addEventListener("change", function(){
    var v = parseInt(sel.value, 10);
    if (v >= 2 && v <= 15) {
      playerCount = v;
      renderSetup();
    }
  });
})();

// 規則視窗主持人引導專區（4 篇結語輪播）
(function initRulesGuideCarousel(){
  var card = document.getElementById("rulesGuideCardText");
  var page = document.getElementById("rulesGuidePage");
  var prev = document.getElementById("btnRulesGuidePrev");
  var next = document.getElementById("btnRulesGuideNext");
  if (!card || !page || !prev || !next) return;
  var guides = HOST_GUIDES;
  var idx = 0;
  function render(){
    card.textContent = guides[idx];
    page.textContent = (idx + 1) + " / " + guides.length;
  }
  prev.addEventListener("click", function(){ idx = (idx - 1 + guides.length) % guides.length; render(); });
  next.addEventListener("click", function(){ idx = (idx + 1) % guides.length; render(); });
  render();
})();

// 頂部 5 級難度下拉選單同步
(function initDifficultySelect(){
  var sel = document.getElementById("selectDifficulty");
  if (!sel) return;
  sel.value = String(selectedDifficulty);
  sel.addEventListener("change", function(){
    var v = parseInt(sel.value, 10);
    if (DIFFICULTY_LEVELS[v]) selectedDifficulty = v;
  });
})();

// 題庫視窗雙分頁切換與「模式」分頁雙向同步
(function initBankTabsAndMode(){
  var tabBtns = document.querySelectorAll("[data-bank-tab]");
  var paneMode = document.getElementById("tabBankMode");
  var paneList = document.getElementById("tabBankList");
  tabBtns.forEach(function(btn){
    btn.addEventListener("click", function(){
      var target = btn.getAttribute("data-bank-tab");
      tabBtns.forEach(function(b){ b.classList.toggle("active", b === btn); });
      if (paneMode) paneMode.hidden = (target !== "tabBankMode");
      if (paneList) paneList.hidden = (target !== "tabBankList");
    });
  });

  var mDiff = document.getElementById("modalSelectDifficulty");
  var tDiff = document.getElementById("selectDifficulty");
  if (mDiff && tDiff) {
    mDiff.value = tDiff.value;
    mDiff.addEventListener("change", function(){
      tDiff.value = mDiff.value;
      tDiff.dispatchEvent(new Event("change"));
    });
    tDiff.addEventListener("change", function(){ mDiff.value = tDiff.value; });
  }

  var mPlayers = document.getElementById("modalSelectPlayerCount");
  var tPlayers = document.getElementById("selectPlayerCount");
  if (mPlayers && tPlayers) {
    mPlayers.innerHTML = tPlayers.innerHTML;
    mPlayers.value = tPlayers.value;
    mPlayers.addEventListener("change", function(){
      tPlayers.value = mPlayers.value;
      tPlayers.dispatchEvent(new Event("change"));
    });
    tPlayers.addEventListener("change", function(){ mPlayers.value = tPlayers.value; });
  }

  var topicModeSel = document.getElementById("selectTopicMode");
  if (topicModeSel) {
    topicModeSel.value = topicDrawMode;
    topicModeSel.addEventListener("change", function(){
      topicDrawMode = topicModeSel.value;
      try { localStorage.setItem(TOPIC_MODE_KEY, topicDrawMode); } catch (e) {}
    });
  }

  var mCat = document.getElementById("modalSelectCategory");
  var tCat = document.getElementById("selectStartCategory");
  if (mCat && tCat) {
    mCat.innerHTML = tCat.innerHTML;
    mCat.value = tCat.value;
    mCat.addEventListener("change", function(){
      tCat.value = mCat.value;
      tCat.dispatchEvent(new Event("change"));
    });
    tCat.addEventListener("change", function(){ mCat.value = tCat.value; });
  }
})();
})(); // 主函式收尾：所有初始化程序共用同一層變數範圍，避免共用的 DOM 捷徑與遊戲狀態越界
