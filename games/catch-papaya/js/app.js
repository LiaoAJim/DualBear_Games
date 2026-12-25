/**
 * 《雙熊接木瓜（破冰互動版）》主控制器
 * 支援自訂時間（含 5 分鐘與不計時間）、自訂生命（含無限）、每誤接 N 顆觸發大字話題卡、6 大分類題庫管理
 */
import { TopicBank } from './bank.js';

const BEST_KEY = 'dualbear_papaya_best_v2';
const SOUND_KEY = 'dualbear_papaya_sound_v1';
const SETTINGS_KEY = 'dualbear_papaya_settings_v1';

const CLOSING_CARDS = [
  {
    title: '🕊️ 恩典接納篇：接住祝福，也接納不完美（適合輕鬆溫馨、新朋友多）',
    text: '「雅各書 1:17 說：各樣美善的恩賜和各樣全備的賞賜都是從上頭來的。」剛才我們在木瓜園裡努力接住好木瓜、閃開壞木瓜，有時還是會手滑接錯。人生也是如此，我們不需要做到 100 分才配被愛；在這個大家庭裡，就算接錯了也有夥伴陪你一起笑、一起重新開始！'
  },
  {
    title: '🙈 信任配搭篇：盲眼指揮官與肢體的信任（適合熱鬧互相吐槽後）',
    text: '在「盲眼指揮官」模式裡，閉上眼睛的人必須完全信任夥伴的聲音引導。很多時候我們在生活中面對未知，也會感到害怕看不清方向；但當我們願意信任神、也信任身邊的屬靈夥伴，就能在彼此配搭中走得更穩、更喜樂！'
  },
  {
    title: '🌱 生命分辨篇：分辨生命中的好木瓜與壞木瓜（適合探討信仰生活）',
    text: '遊戲裡只要看清黃木瓜、青木瓜與發霉木瓜，就能守住分數。日常的選擇與人際關係也一樣，願神賜給我們屬天的智慧與分辨力，懂得遠離消耗生命的「壞木瓜」，把時間和心力留給真正造就彼此的美好事物。'
  },
  {
    title: '🙏 祝福短禱篇：為今晚的歡笑與連結感恩（適合想快速收尾直接禱告）',
    text: '親愛的天父，感謝祢賜給我們今晚這麼歡樂的時光，透過接木瓜與破冰話題，讓我們的心更靠近彼此。求祢繼續看顧每位夥伴接下來的工作、學業與家庭，願祢的喜樂與平安常在我們當中。阿們！'
  }
];

const LINES = {
  gold: '✨ 黃金完熟木瓜！+30 分，還可獲得園長特權喔！',
  streak5: '五連擊！手感來了，接下來每顆 +15 分！',
  streak10: '十連擊！每顆 +20 分，還幫你補回愛心！',
  streak15: '十五連擊，木瓜園要被你接完了！',
  mold: [
    '欸，那顆發霉了！綠綠的還接？',
    '這顆霉到可以當起司了！',
    '發霉的就讓它落地吧，拜託！'
  ],
  worm: [
    '有蟲！蟲蟲還跟你打招呼呢！',
    '那隻蟲住得比你還舒服～',
    '這顆是蟲的套房，不是木瓜！'
  ]
};

class CatchPapayaApp {
  constructor() {
    this.bank = new TopicBank();
    this.settings = this.loadSettings();
    this.bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    this.soundEnabled = localStorage.getItem(SOUND_KEY) !== 'false';

    this.playMode = 'pk'; // 'pk' | 'blind'
    this.mode = 'ready'; // 'ready' | 'playing' | 'paused' | 'ended'
    this.score = 0;
    this.lives = 3;
    this.timeLeft = 30;
    this.elapsedPlay = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.yellowCaught = 0;
    this.greenCaught = 0;
    this.goldCaught = 0;
    this.moldHits = 0;
    this.wormHits = 0;
    this.badHitTotal = 0;

    this.items = [];
    this.spawnAcc = 0;
    this.stageW = 0;
    this.stageH = 0;
    this.playerW = 120;
    this.playerH = 128;
    this.playerX = 0;
    this.targetX = 0;
    this.keys = {};
    this.dragging = false;
    this.rafId = null;
    this.lastTs = 0;
    this.warnedFive = false;
    this.hintShown = false;
    this.moldLineIdx = 0;
    this.wormLineIdx = 0;

    this.roastWithTopic = false;
    this.roastUnlockAt = 0;
    this.roastAnchorX = null;
    this.closingIdx = 0;
    this.audioCtx = null;
    this.selectedFilterCat = 'ALL';

    this.initDOM();
    this.bindEvents();
    this.syncSettingsUI();
    this.updateCategoryDropdowns();
    this.renderClosing();
    this.measure();
    this.updateHud();
  }

  loadSettings() {
    const defaults = { duration: 30, lives: 3, triggerEvery: 1, category: 'ALL' };
    try {
      const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return { ...defaults, ...raw };
      }
    } catch (e) {}
    return defaults;
  }

  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch (e) {}
  }

  initDOM() {
    this.stage = document.getElementById('stage');
    this.playerEl = document.getElementById('player');
    this.hintEl = document.getElementById('hint');
    this.flashEl = document.getElementById('flash');
    this.blindBanner = document.getElementById('blindBanner');
    this.blindDirHints = document.getElementById('blindDirHints');
    this.btnEndEarly = document.getElementById('btnEndEarly');

    this.scoreVal = document.getElementById('scoreVal');
    this.timeVal = document.getElementById('timeVal');
    this.timeUnit = document.getElementById('timeUnit');
    this.timeCell = document.getElementById('timeCell');
    this.timeBar = document.getElementById('timeBar');
    this.timeBarFill = document.getElementById('timeBarFill');
    this.heartsEl = document.getElementById('hearts');

    this.startScreen = document.getElementById('startScreen');
    this.endScreen = document.getElementById('endScreen');
    this.bestScoreVal = document.getElementById('bestScoreVal');
    this.newRecordBadge = document.getElementById('newRecordBadge');
    this.soundBtn = document.getElementById('soundBtn');
    this.btnNavBack = document.getElementById('btnNavBack');
    this.navBackIcon = document.getElementById('navBackIcon');
    this.navBackText = document.getElementById('navBackText');
    this.bankBtn = document.getElementById('bankBtn');
    this.helpBtn = document.getElementById('helpBtn');

    this.modePkBtn = document.getElementById('modePkBtn');
    this.modeBlindBtn = document.getElementById('modeBlindBtn');
    this.rulesSummaryBtn = document.getElementById('rulesSummaryBtn');

    this.roastModal = document.getElementById('roastModal');
    this.roastText = document.getElementById('roastText');
    this.roastResumeHint = document.getElementById('roastResumeHint');
    this.roastTopicBox = document.getElementById('roastTopicBox');
    this.roastTopicLabel = document.getElementById('roastTopicLabel');
    this.roastTopicText = document.getElementById('roastTopicText');
    this.btnRoastSwap = document.getElementById('btnRoastSwap');
    this.btnRoastGo = document.getElementById('btnRoastGo');

    this.icebreakerTitle = document.getElementById('icebreakerTitle');
    this.icebreakerText = document.getElementById('icebreakerText');
    this.drawTopicBtn = document.getElementById('drawTopicBtn');

    this.modalBank = document.getElementById('modalBank');
    this.bankTabBtns = document.querySelectorAll('.bank-tab-btn');
    this.bankTabPanes = document.querySelectorAll('.bank-tab-pane');
    this.selectDuration = document.getElementById('selectDuration');
    this.selectLives = document.getElementById('selectLives');
    this.selectTriggerEvery = document.getElementById('selectTriggerEvery');
    this.selectPlayCategory = document.getElementById('selectPlayCategory');
    this.selectStartCategory = document.getElementById('selectStartCategory');
    this.selectTopicMode = document.getElementById('selectTopicMode');
    this.bankCount = document.getElementById('bankCount');
    this.btnCheckAll = document.getElementById('btnCheckAll');
    this.btnUncheckAll = document.getElementById('btnUncheckAll');
    this.btnResetDefault = document.getElementById('btnResetDefault');
    this.selectCategoryFilter = document.getElementById('selectCategoryFilter');
    this.topicsTableBody = document.getElementById('topicsTableBody');
    this.inputNewCategory = document.getElementById('inputNewCategory');
    this.inputNewTopicText = document.getElementById('inputNewTopicText');
    this.btnSaveNewTopic = document.getElementById('btnSaveNewTopic');
    this.textareaImport = document.getElementById('textareaImport');
    this.btnExecuteImport = document.getElementById('btnExecuteImport');
    this.btnDownloadTxt = document.getElementById('btnDownloadTxt');

    this.modalHelp = document.getElementById('modalHelp');
    this.closingTitle = document.getElementById('closingTitle');
    this.closingText = document.getElementById('closingText');
    this.closingCounter = document.getElementById('closingCounter');
    this.btnPrevClosing = document.getElementById('btnPrevClosing');
    this.btnNextClosing = document.getElementById('btnNextClosing');

    if (this.bestScoreVal) this.bestScoreVal.textContent = this.bestScore;
    this.soundBtn.textContent = this.soundEnabled ? '🔊' : '🔇';
  }

  bindEvents() {
    this.soundBtn.addEventListener('click', () => {
      this.soundEnabled = !this.soundEnabled;
      this.soundBtn.textContent = this.soundEnabled ? '🔊' : '🔇';
      try { localStorage.setItem(SOUND_KEY, String(this.soundEnabled)); } catch (e) {}
      if (this.soundEnabled) { this.ensureAudio(); this.beep(520, 0.08, 'sine', 0.05); }
    });

    if (this.btnNavBack) {
      this.btnNavBack.addEventListener('click', (e) => {
        if (this.mode === 'playing' || this.mode === 'paused') {
          e.preventDefault();
          this.mode = 'ready';
          if (this.rafId) cancelAnimationFrame(this.rafId);
          this.clearItems();
          this.roastModal.hidden = true;
          this.hintEl.hidden = true;
          this.blindBanner.hidden = true;
          if (this.blindDirHints) this.blindDirHints.hidden = true;
          this.btnEndEarly.hidden = true;
          this.startScreen.hidden = false;
          if (this.navBackIcon) this.navBackIcon.textContent = '🏠';
          if (this.navBackText) this.navBackText.textContent = '回大廳';
        }
      });
    }
    this.bankBtn.addEventListener('click', () => this.openBankModal('tabSettings'));
    if (this.rulesSummaryBtn) this.rulesSummaryBtn.addEventListener('click', () => this.openBankModal('tabSettings'));
    this.helpBtn.addEventListener('click', () => this.modalHelp.classList.add('open'));

    document.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.getAttribute('data-close'))?.classList.remove('open');
      });
    });
    document.querySelectorAll('.modal-backdrop').forEach(bd => {
      bd.addEventListener('click', e => { if (e.target === bd) bd.classList.remove('open'); });
    });

    const selectGameMode = document.getElementById('selectGameMode');
    if (selectGameMode) {
      selectGameMode.value = this.playMode || 'pk';
      selectGameMode.addEventListener('change', e => {
        const prevMode = this.playMode;
        this.playMode = e.target.value;
        // 同步舊版模式按鈕狀態（若存在）
        if (this.modePkBtn && this.modeBlindBtn) {
          this.modePkBtn.classList.toggle('active', this.playMode === 'pk');
          this.modeBlindBtn.classList.toggle('active', this.playMode === 'blind');
        }
        if (this.mode === 'playing' || this.mode === 'paused') {
          this.blindBanner.hidden = this.playMode !== 'blind';
          if (this.blindDirHints) this.blindDirHints.hidden = this.playMode !== 'blind';
          if (prevMode !== this.playMode && Array.isArray(this.items)) {
            const factor = this.playMode === 'blind' ? 0.65 : (1 / 0.65);
            this.items.forEach(it => { if (typeof it.vy === 'number') it.vy *= factor; });
          }
        }
      });
    }
    if (this.modePkBtn && this.modeBlindBtn) {
      const applyPlayMode = (nextMode) => {
        const prevMode = this.playMode;
        this.playMode = nextMode;
        this.modePkBtn.classList.toggle('active', this.playMode === 'pk');
        this.modeBlindBtn.classList.toggle('active', this.playMode === 'blind');
        if (selectGameMode) selectGameMode.value = this.playMode;
        if (this.mode === 'playing' || this.mode === 'paused') {
          this.blindBanner.hidden = this.playMode !== 'blind';
          if (this.blindDirHints) this.blindDirHints.hidden = this.playMode !== 'blind';
          if (prevMode !== this.playMode && Array.isArray(this.items)) {
            const factor = this.playMode === 'blind' ? 0.65 : (1 / 0.65);
            this.items.forEach(it => { if (typeof it.vy === 'number') it.vy *= factor; });
          }
        }
      };
      this.modePkBtn.addEventListener('click', () => applyPlayMode('pk'));
      this.modeBlindBtn.addEventListener('click', () => applyPlayMode('blind'));
    }

    // 規則設定變更
    this.selectDuration.addEventListener('change', e => {
      this.settings.duration = parseInt(e.target.value, 10);
      this.saveSettings();
      this.syncSettingsUI();
      this.updateHud();
    });
    this.selectLives.addEventListener('change', e => {
      this.settings.lives = parseInt(e.target.value, 10);
      this.saveSettings();
      this.syncSettingsUI();
      this.updateHud();
    });
    this.selectTriggerEvery.addEventListener('change', e => {
      this.settings.triggerEvery = parseInt(e.target.value, 10) || 1;
      this.saveSettings();
      this.syncSettingsUI();
    });
    this.selectPlayCategory.addEventListener('change', e => {
      this.settings.category = e.target.value;
      if (this.selectStartCategory) this.selectStartCategory.value = e.target.value;
      this.saveSettings();
      this.syncSettingsUI();
    });
    if (this.selectStartCategory) {
      this.selectStartCategory.addEventListener('change', e => {
        this.settings.category = e.target.value;
        this.selectPlayCategory.value = e.target.value;
        this.saveSettings();
        this.syncSettingsUI();
      });
    }
    this.selectTopicMode.addEventListener('change', e => {
      this.bank.setMode(e.target.value);
    });

    // 題庫分頁與操作
    this.bankTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-tab');
        this.bankTabBtns.forEach(b => b.classList.remove('active'));
        this.bankTabPanes.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(id)?.classList.add('active');
      });
    });
    const toggleSubPane = (targetId) => {
      const target = document.getElementById(targetId);
      if (!target) return;
      const isOpen = target.classList.contains('active');
      document.getElementById('tabAdd')?.classList.remove('active');
      document.getElementById('tabIO')?.classList.remove('active');
      if (!isOpen) target.classList.add('active');
    };
    document.getElementById('btnToggleAdd')?.addEventListener('click', () => toggleSubPane('tabAdd'));
    document.getElementById('btnToggleIO')?.addEventListener('click', () => toggleSubPane('tabIO'));
    this.selectCategoryFilter.addEventListener('change', e => {
      this.selectedFilterCat = e.target.value;
      this.renderTopicsTable();
    });
    this.btnCheckAll.addEventListener('click', () => { this.bank.checkAll(this.getFilteredTopics()); this.renderTopicsTable(); });
    this.btnUncheckAll.addEventListener('click', () => { this.bank.uncheckAll(this.getFilteredTopics()); this.renderTopicsTable(); });
    this.btnResetDefault.addEventListener('click', () => {
      if (confirm('確定要重設回原廠 90 題話題卡嗎？')) {
        this.bank.resetToDefault();
        this.updateCategoryDropdowns();
        this.renderTopicsTable();
      }
    });
    this.btnSaveNewTopic.addEventListener('click', () => this.handleSaveNewTopic());
    this.btnExecuteImport.addEventListener('click', () => this.handleImportTxt());
    this.btnDownloadTxt.addEventListener('click', () => this.handleDownloadTxt());

    // 吐槽暫停恢復
    this.btnRoastSwap.addEventListener('click', () => {
      const topic = this.drawTopicFromBank();
      this.roastTopicText.textContent = topic.text;
      this.roastTopicLabel.textContent = this.playMode === 'blind'
        ? `🙈 ${topic.category}｜指揮官與操作者一起回答（或互相甩鍋）：`
        : `💬 ${topic.category}｜先回答再繼續：`;
      this.ensureAudio();
      this.beep(784, 0.08, 'triangle', 0.05);
    });
    this.btnRoastGo.addEventListener('click', () => {
      this.ensureAudio();
      this.beep(523, 0.08, 'sine', 0.05);
      this.resumeFromRoast();
    });

    // 結束本輪（不計時用）
    this.btnEndEarly.addEventListener('click', () => this.endGame(false));

    // 結算與遊戲控制
    this.drawTopicBtn.addEventListener('click', () => {
      const topic = this.drawTopicFromBank();
      this.icebreakerTitle.textContent = `💬 破冰話題卡（${topic.category}）`;
      this.icebreakerText.textContent = topic.text;
      this.ensureAudio();
      this.beep(784, 0.1, 'triangle', 0.05);
    });
    document.getElementById('startBtn').addEventListener('click', () => this.startGame());
    document.getElementById('restartBtn').addEventListener('click', () => this.startGame());
    document.getElementById('copyBtn').addEventListener('click', () => this.copyResult());

    this.btnPrevClosing.addEventListener('click', () => {
      this.closingIdx = (this.closingIdx - 1 + CLOSING_CARDS.length) % CLOSING_CARDS.length;
      this.renderClosing();
    });
    this.btnNextClosing.addEventListener('click', () => {
      this.closingIdx = (this.closingIdx + 1) % CLOSING_CARDS.length;
      this.renderClosing();
    });

    // 舞台輸入
    this.stage.addEventListener('pointerdown', e => {
      if (this.mode === 'paused') {
        if (!this.roastWithTopic && performance.now() >= this.roastUnlockAt) {
          this.dragging = true;
          this.roastAnchorX = e.clientX;
          try { this.stage.setPointerCapture(e.pointerId); } catch (err) {}
          this.pointerToTarget(e);
          this.resumeFromRoast();
          e.preventDefault();
        }
        return;
      }
      if (this.mode !== 'playing') return;
      this.dragging = true;
      this.hintEl.hidden = true;
      try { this.stage.setPointerCapture(e.pointerId); } catch (err) {}
      this.pointerToTarget(e);
      e.preventDefault();
    });

    this.stage.addEventListener('pointermove', e => {
      if (this.mode === 'paused') {
        if (!this.roastWithTopic && performance.now() >= this.roastUnlockAt) {
          if (this.roastAnchorX === null) { this.roastAnchorX = e.clientX; return; }
          if (Math.abs(e.clientX - this.roastAnchorX) >= 12) {
            if (e.pointerType !== 'mouse') this.dragging = true;
            this.pointerToTarget(e);
            this.resumeFromRoast();
          }
        }
        return;
      }
      if (this.mode !== 'playing') return;
      if (!this.dragging && e.pointerType !== 'mouse') return;
      this.pointerToTarget(e);
      if (this.dragging) e.preventDefault();
    });

    const endDrag = () => { this.dragging = false; };
    window.addEventListener('pointermove', e => {
      if (this.mode === 'playing' && this.playMode === 'blind' && e.pointerType === 'mouse') {
        this.pointerToTarget(e);
      }
    });
    this.stage.addEventListener('pointerup', endDrag);
    this.stage.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', e => {
      if (this.mode === 'paused' && !this.roastWithTopic && performance.now() >= this.roastUnlockAt) {
        if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) {
          e.preventDefault();
          this.keys[e.key] = true;
          this.resumeFromRoast();
          return;
        }
      }
      if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key) && this.mode === 'playing') e.preventDefault();
      this.keys[e.key] = true;
      if ((e.key === 'Enter' || e.key === ' ') && this.mode === 'ready') {
        const active = document.activeElement;
        if (!active || active === document.body) { e.preventDefault(); this.startGame(); }
      }
    });
    window.addEventListener('keyup', e => { this.keys[e.key] = false; });
    window.addEventListener('resize', () => this.measure());
  }

  syncSettingsUI() {
    this.selectDuration.value = String(this.settings.duration);
    this.selectLives.value = String(this.settings.lives);
    this.selectTriggerEvery.value = String(this.settings.triggerEvery);
    this.selectTopicMode.value = this.bank.mode;

    const durLabel = this.settings.duration === 0
      ? '∞ 不計時'
      : (this.settings.duration >= 60 ? `${this.settings.duration / 60}分鐘` : `${this.settings.duration}秒`);
    const livesLabel = this.settings.lives === 0 ? '∞命' : `${this.settings.lives}命`;
    const catLabel = this.settings.category === 'ALL' ? '全分類' : this.settings.category;
    if (this.rulesSummaryBtn) {
      this.rulesSummaryBtn.textContent = `⏱️ ${durLabel} · ❤️ ${livesLabel} · 💬 每${this.settings.triggerEvery}壞瓜抽(${catLabel}) ⚙️`;
    }

    if (this.mode !== 'playing' && this.mode !== 'paused') {
      this.timeLeft = this.settings.duration;
      this.lives = this.settings.lives;
    }
  }

  openBankModal(tabId) {
    this.syncSettingsUI();
    this.updateCategoryDropdowns();
    this.renderTopicsTable();
    this.bankTabBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tabId));
    this.bankTabPanes.forEach(p => p.classList.toggle('active', p.id === tabId));
    this.modalBank.classList.add('open');
  }

  drawTopicFromBank() {
    const t = this.bank.nextTopic(this.settings.category);
    return t || { category: '輕鬆破冰', text: '分享一件這週讓你覺得最開心的小事！' };
  }

  ensureAudio() {
    if (!this.soundEnabled) return;
    if (this.audioCtx) { if (this.audioCtx.state === 'suspended') this.audioCtx.resume(); return; }
    try { this.audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.audioCtx = null; }
  }

  beep(freq, dur, type, vol, slideTo) {
    if (!this.soundEnabled || !this.audioCtx) return;
    try {
      const t = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) {}
  }

  measure() {
    const r = this.stage.getBoundingClientRect();
    this.stageW = r.width;
    this.stageH = r.height;
    this.playerW = this.playerEl.offsetWidth || 90;
    this.playerH = this.playerW * 494 / 383;
    if (this.mode !== 'playing') { this.playerX = this.targetX = this.stageW / 2; }
    this.clampTarget();
    this.renderPlayer();
  }

  clampTarget() {
    const margin = this.playerW * 0.36;
    this.targetX = Math.max(margin, Math.min(this.stageW - margin, this.targetX));
  }

  pointerToTarget(e) {
    const r = this.stage.getBoundingClientRect();
    this.targetX = e.clientX - r.left;
    this.clampTarget();
  }

  renderPlayer() {
    const tilt = Math.max(-6, Math.min(6, (this.targetX - this.playerX) * 0.05));
    this.playerEl.style.transform = `translateX(${this.playerX - this.playerW / 2}px) rotate(${tilt}deg)`;
  }

  catchY() { return this.stageH - 6 - this.playerH * 0.24; }
  groundY() { return this.stageH - 14; }

  updateHud() {
    this.scoreVal.textContent = this.score;

    if (this.settings.duration === 0) {
      this.timeVal.textContent = '∞';
      this.timeUnit.textContent = '';
      this.timeCell.classList.remove('low');
      this.timeBar.classList.add('is-infinite');
      this.timeBarFill.style.width = '100%';
    } else {
      this.timeBar.classList.remove('is-infinite');
      this.timeUnit.textContent = ' 秒';
      const t = Math.max(0, Math.ceil(this.timeLeft));
      this.timeVal.textContent = t;
      const low = this.mode === 'playing' && this.timeLeft <= 5.05;
      this.timeCell.classList.toggle('low', low);
      this.timeBarFill.style.width = `${Math.max(0, this.timeLeft / this.settings.duration * 100)}%`;
      this.timeBarFill.classList.toggle('low', low);
    }

    if (this.settings.lives === 0) {
      this.heartsEl.innerHTML = '<span class="hearts-infinite">∞</span>';
    } else {
      const total = this.settings.lives;
      let html = '';
      for (let i = 0; i < total; i++) {
        const lostCls = i >= this.lives ? ' class="lost"' : '';
        html += `<img src="assets/heartArt.svg" alt=""${lostCls}>`;
      }
      this.heartsEl.innerHTML = html;
    }
  }

  spawn() {
    const progress = this.settings.duration > 0
      ? Math.min(1, (this.settings.duration - this.timeLeft) / this.settings.duration)
      : Math.min(1, this.elapsedPlay / 60);
    const badP = 0.20 + 0.08 * progress;
    const goldP = 0.08;
    const roll = Math.random();
    const type = roll < badP
      ? (Math.random() < 0.5 ? 'mold' : 'worm')
      : (roll < badP + goldP ? 'gold' : (Math.random() < 0.5 ? 'yellow' : 'green'));

    const defs = {
      yellow: { art: 'assets/papaya-yellow.svg', w: 69, h: 90 },
      green: { art: 'assets/papaya-green.svg', w: 69, h: 90 },
      gold: { art: 'assets/papaya-gold.svg', w: 72, h: 93 },
      mold: { art: 'assets/papaya-moldy.svg', w: 69, h: 90 },
      worm: { art: 'assets/papaya-wormy.svg', w: 69, h: 90 }
    };
    const def = defs[type];
    const el = document.createElement('div');
    el.className = 'item' + (type === 'gold' ? ' gold' : '');
    el.style.width = `${def.w}px`;
    el.style.height = `${def.h}px`;
    el.innerHTML = `<img src="${def.art}" alt="">`;
    this.stage.appendChild(el);

    const margin = 48;
    const x = margin + Math.random() * Math.max(10, this.stageW - margin * 2);
    const ramp = 1 + 0.35 * progress;
    const blindSlow = this.playMode === 'blind' ? 0.65 : 1;
    const vy = this.stageH * (0.40 + Math.random() * 0.20) * ramp * blindSlow * (type === 'gold' ? 1.25 : 1);
    this.items.push({
      el, type, x, drawX: x, y: -def.h - 6, vy,
      w: def.w, h: def.h,
      rot: (Math.random() - 0.5) * 24,
      vr: (Math.random() - 0.5) * 70,
      sway: Math.random() * Math.PI * 2
    });
  }

  clearItems() {
    this.items.forEach(it => { if (it.el.parentNode) it.el.parentNode.removeChild(it.el); });
    this.items = [];
  }

  floatScore(x, y, text, cls) {
    const el = document.createElement('div');
    el.className = 'float-score' + (cls ? ` ${cls}` : '');
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.stage.appendChild(el);
    el.addEventListener('animationend', () => { if (el.parentNode) el.parentNode.removeChild(el); });
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1000);
  }

  retrigger(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 460);
  }

  showRoastPause(text, withTopic) {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.dragging = false;
    this.roastText.textContent = text;
    this.roastWithTopic = Boolean(withTopic);
    this.roastUnlockAt = performance.now() + 450;
    this.roastAnchorX = null;

    if (this.roastWithTopic) {
      this.roastResumeHint.hidden = true;
      this.roastTopicBox.hidden = false;
      const topic = this.drawTopicFromBank();
      this.roastTopicLabel.textContent = this.playMode === 'blind'
        ? `🙈 ${topic.category}｜指揮官與操作者一起回答（或互相甩鍋）：`
        : `💬 ${topic.category}｜先回答破冰話題再繼續：`;
      this.roastTopicText.textContent = topic.text;
    } else {
      this.roastTopicBox.hidden = true;
      this.roastResumeHint.hidden = false;
    }
    this.roastModal.hidden = false;
  }

  resumeFromRoast() {
    if (this.mode !== 'paused') return;
    this.roastModal.hidden = true;
    this.mode = 'playing';
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(ts => this.frame(ts));
  }

  onCatch(it) {
    if (it.type === 'mold' || it.type === 'worm') {
      this.score = Math.max(0, this.score - 10);
      if (this.settings.lives > 0) this.lives -= 1;
      if (it.type === 'mold') this.moldHits += 1; else this.wormHits += 1;
      this.badHitTotal += 1;
      this.streak = 0;

      this.floatScore(it.drawX, this.catchY() - 26, '−10', 'bad');
      this.flashEl.classList.add('on');
      setTimeout(() => this.flashEl.classList.remove('on'), 90);
      this.retrigger(this.stage, 'shake');
      this.retrigger(this.playerEl, 'hurt');
      this.beep(220, 0.22, 'sawtooth', 0.05, 110);

      const line = it.type === 'mold'
        ? LINES.mold[this.moldLineIdx++ % LINES.mold.length]
        : LINES.worm[this.wormLineIdx++ % LINES.worm.length];

      this.updateHud();
      if (this.settings.lives > 0 && this.lives <= 0) {
        this.endGame(true);
        return;
      }
      if (this.badHitTotal % this.settings.triggerEvery === 0) {
        this.showRoastPause(line, true);
      }
      return;
    }

    this.streak += 1;
    if (this.streak > this.bestStreak) this.bestStreak = this.streak;

    let pts = 10;
    let roastLine = null;
    if (it.type === 'gold') {
      pts = 30;
      this.goldCaught += 1;
      this.floatScore(it.drawX, this.catchY() - 28, '+30 ✨', 'gold');
      roastLine = LINES.gold;
      this.beep(880, 0.14, 'triangle', 0.07, 1174);
    } else {
      if (this.streak >= 10) pts = 20;
      else if (this.streak >= 5) pts = 15;
      if (it.type === 'yellow') this.yellowCaught += 1; else this.greenCaught += 1;
      this.floatScore(it.drawX, this.catchY() - 26, `+${pts}`, it.type === 'green' ? 'green' : '');
      this.beep(520 + Math.min(this.streak, 10) * 36, 0.1, 'sine', 0.055);
    }
    this.score += pts;

    if (this.streak === 10 && this.settings.lives > 0 && this.lives < this.settings.lives) {
      this.lives += 1;
      this.floatScore(it.drawX, this.catchY() - 52, '♥+1', 'green');
    }

    this.retrigger(this.playerEl, 'bounce');
    if (this.streak === 5) roastLine = LINES.streak5;
    else if (this.streak === 10) roastLine = LINES.streak10;
    else if (this.streak === 15) roastLine = LINES.streak15;

    this.updateHud();
    if (roastLine) this.showRoastPause(roastLine, false);
  }

  onMiss(it) {
    if (it.type === 'mold' || it.type === 'worm') return;
    this.streak = 0;
    it.el.classList.add('splat');
    it.el.style.transform = `translate(${it.drawX - it.w / 2}px,${this.groundY() - it.h * 0.55}px) scale(1.25,.55)`;
    setTimeout(() => { if (it.el.parentNode) it.el.parentNode.removeChild(it.el); }, 320);
  }

  frame(ts) {
    if (this.mode !== 'playing') return;
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0.016);
    this.lastTs = ts;
    this.elapsedPlay += dt;

    if (this.settings.duration > 0) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 5.05 && !this.warnedFive && this.timeLeft > 0) {
        this.warnedFive = true;
        this.beep(660, 0.12, 'sine', 0.05);
      }
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.updateHud();
        this.endGame(false);
        return;
      }
    }

    const keySpeed = this.stageW * 1.35;
    if (this.keys.ArrowLeft || this.keys.a) this.targetX -= keySpeed * dt;
    if (this.keys.ArrowRight || this.keys.d) this.targetX += keySpeed * dt;
    this.clampTarget();

    const k = 1 - Math.exp(-dt * 20);
    this.playerX += (this.targetX - this.playerX) * k;
    this.renderPlayer();

    const progress = this.settings.duration > 0
      ? Math.min(1, (this.settings.duration - this.timeLeft) / this.settings.duration)
      : Math.min(1, this.elapsedPlay / 60);
    const interval = 0.68 - 0.25 * progress;
    this.spawnAcc += dt;
    while (this.spawnAcc >= interval) {
      this.spawnAcc -= interval;
      this.spawn();
    }

    const gy = this.groundY();
    const playerTop = this.stageH - 6 - this.playerH * 0.92;
    const playerBottom = this.stageH - 6;
    const hitHalf = this.playerW * 0.38;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.y += it.vy * dt;
      it.rot += it.vr * dt;
      it.sway += dt * 2.2;
      it.drawX = it.x + Math.sin(it.sway) * 4;
      it.el.style.transform = `translate(${it.drawX - it.w / 2}px,${it.y}px) rotate(${it.rot}deg)`;

      const top = it.y;
      const bottom = it.y + it.h;
      const hitX = Math.abs(it.drawX - this.playerX) < hitHalf + it.w * 0.35;
      const hitY = bottom >= playerTop && top <= playerBottom;
      if (hitX && hitY) {
        this.items.splice(i, 1);
        if (it.el.parentNode) it.el.parentNode.removeChild(it.el);
        this.onCatch(it);
        if (this.mode !== 'playing') return;
        continue;
      }
      if (bottom >= gy) {
        this.items.splice(i, 1);
        if (it.type === 'mold' || it.type === 'worm') {
          if (it.el.parentNode) it.el.parentNode.removeChild(it.el);
        } else {
          this.onMiss(it);
        }
      }
    }

    this.updateHud();
    this.rafId = requestAnimationFrame(t => this.frame(t));
  }

  startGame() {
    this.ensureAudio();
    this.clearItems();
    this.score = 0;
    this.lives = this.settings.lives;
    this.timeLeft = this.settings.duration;
    this.elapsedPlay = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.yellowCaught = 0;
    this.greenCaught = 0;
    this.goldCaught = 0;
    this.moldHits = 0;
    this.wormHits = 0;
    this.badHitTotal = 0;
    this.spawnAcc = 0.35;
    this.warnedFive = false;

    this.startScreen.hidden = true;
    this.endScreen.hidden = true;
    this.roastModal.hidden = true;
    this.newRecordBadge.hidden = true;
    this.blindBanner.hidden = this.playMode !== 'blind';
    this.blindDirHints.hidden = this.playMode !== 'blind';
    this.btnEndEarly.hidden = this.settings.duration !== 0;
    if (this.navBackIcon) this.navBackIcon.textContent = '🚪';
    if (this.navBackText) this.navBackText.textContent = '退出';

    this.mode = 'playing';
    this.measure();
    this.playerX = this.targetX = this.stageW / 2;
    this.renderPlayer();
    this.updateHud();

    if (!this.hintShown) {
      this.hintShown = true;
      this.hintEl.hidden = false;
      setTimeout(() => { this.hintEl.hidden = true; }, 2400);
    }
    this.beep(523, 0.12, 'sine', 0.06);
    setTimeout(() => this.beep(784, 0.14, 'sine', 0.06), 110);
    this.lastTs = performance.now();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(ts => this.frame(ts));
  }

  rankFor(s) {
    if (s >= 260) return '木瓜園園長';
    if (s >= 180) return '接瓜高手';
    if (s >= 110) return '友善農夫';
    if (s >= 50) return '新手農夫';
    return '土地守護見習生';
  }

  endGame(died) {
    if (this.mode !== 'playing' && this.mode !== 'paused') return;
    this.mode = 'ended';
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.roastModal.hidden = true;
    this.hintEl.hidden = true;
    this.blindBanner.hidden = true;
    this.blindDirHints.hidden = true;
    this.btnEndEarly.hidden = true;
    if (this.navBackIcon) this.navBackIcon.textContent = '🏠';
    if (this.navBackText) this.navBackText.textContent = '回大廳';
    this.clearItems();
    this.updateHud();

    const isNewRecord = this.score > this.bestScore && this.score > 0;
    if (isNewRecord) {
      this.bestScore = this.score;
      if (this.bestScoreVal) this.bestScoreVal.textContent = this.bestScore;
      try { localStorage.setItem(BEST_KEY, String(this.bestScore)); } catch (e) {}
    }
    this.newRecordBadge.hidden = !isNewRecord;

    const badTotal = this.moldHits + this.wormHits;
    if (badTotal > 0) {
      const topic = this.drawTopicFromBank();
      this.icebreakerTitle.textContent = `💬 本輪誤接 ${badTotal} 顆壞木瓜（${topic.category}）`;
      this.icebreakerText.textContent = topic.text;
    } else if (this.goldCaught > 0) {
      this.icebreakerTitle.textContent = '✨ 完美接到黃金木瓜！獲得園長特權';
      this.icebreakerText.textContent = '零失誤過關！你可以指定下一位上場苦主，或請大家為你歡呼！';
    } else {
      this.icebreakerTitle.textContent = '💬 破冰互動話題卡（可選抽）';
      this.icebreakerText.textContent = '點擊下方按鈕抽一張話題卡，跟大家聊聊吧！';
    }

    document.getElementById('endLabel').textContent = died ? '壞木瓜接太多了' : '本輪結束';
    document.getElementById('finalScore').textContent = this.score;
    document.getElementById('rankTitle').textContent = this.rankFor(this.score);
    document.getElementById('endStats').innerHTML =
      `黃木瓜 <b>${this.yellowCaught}</b> · 青木瓜 <b>${this.greenCaught}</b> · 黃金 <b>${this.goldCaught}</b><br/>最高連擊 <b>${this.bestStreak}</b> 顆 · 誤接壞木瓜 <b>${badTotal}</b> 顆`;
    document.getElementById('copyFeedback').textContent = '';

    if (died) this.beep(330, 0.35, 'triangle', 0.06, 165);
    else { this.beep(659, 0.14, 'sine', 0.06); setTimeout(() => this.beep(880, 0.2, 'sine', 0.06), 130); }
    setTimeout(() => { this.endScreen.hidden = false; }, 320);
  }

  // 題庫管理
  updateCategoryDropdowns() {
    const cats = Array.from(new Set(this.bank.topics.map(t => t.category))).filter(Boolean);
    const total = this.bank.topics.length;

    let playHtml = `<option value="ALL">🌐 全部分類 (${total} 題)</option>`;
    let filterHtml = `<option value="ALL">🌐 全部 (${total} 題)</option>`;
    cats.forEach(c => {
      const cnt = this.bank.topics.filter(t => t.category === c).length;
      playHtml += `<option value="${c}">🎯 ${c} (${cnt} 題)</option>`;
      filterHtml += `<option value="${c}">${c} (${cnt} 題)</option>`;
    });

    this.selectPlayCategory.innerHTML = playHtml;
    this.selectPlayCategory.value = cats.includes(this.settings.category) ? this.settings.category : 'ALL';
    this.settings.category = this.selectPlayCategory.value;
    if (this.selectStartCategory) {
      this.selectStartCategory.innerHTML = playHtml;
      this.selectStartCategory.value = this.settings.category;
    }

    this.selectCategoryFilter.innerHTML = filterHtml;
    this.selectCategoryFilter.value = cats.includes(this.selectedFilterCat) ? this.selectedFilterCat : 'ALL';
    this.selectedFilterCat = this.selectCategoryFilter.value;
  }

  getFilteredTopics() {
    if (!this.selectedFilterCat || this.selectedFilterCat === 'ALL') return this.bank.topics;
    return this.bank.topics.filter(t => t.category === this.selectedFilterCat);
  }

  renderTopicsTable() {
    const set = new Set(this.bank.checkedIds);
    const list = this.getFilteredTopics();
    if (this.bankCount) {
      this.bankCount.textContent = this.bank.checkedIds.length;
    }

    if (list.length === 0) {
      this.topicsTableBody.innerHTML = '<tr><td colspan="5" class="cell-center">此分類目前沒有話題，請新增或切換分類！</td></tr>';
      return;
    }

    this.topicsTableBody.innerHTML = list.map((t, idx) => `
      <tr>
        <td class="cell-index">${idx + 1}</td>
        <td class="cell-center"><input type="checkbox" data-id="${t.id}" ${set.has(t.id) ? 'checked' : ''} /></td>
        <td class="cell-category">${t.category}</td>
        <td>${t.text}</td>
        <td class="cell-center"><button type="button" class="btn-icon-nav" data-del-id="${t.id}">🗑️</button></td>
      </tr>
    `).join('');

    this.topicsTableBody.querySelectorAll('input[type="checkbox"]').forEach(box => {
      box.addEventListener('change', e => this.bank.toggleCheck(e.target.getAttribute('data-id')));
    });
    this.topicsTableBody.querySelectorAll('button[data-del-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.bank.deleteTopic(btn.getAttribute('data-del-id'));
        this.updateCategoryDropdowns();
        this.renderTopicsTable();
      });
    });
  }

  handleSaveNewTopic() {
    const cat = this.inputNewCategory.value.trim() || '自訂話題';
    const text = this.inputNewTopicText.value.trim();
    if (!text) { alert('請輸入話題內容！'); return; }
    this.bank.addTopic(cat, text);
    this.inputNewTopicText.value = '';
    this.updateCategoryDropdowns();
    this.renderTopicsTable();
    alert('✅ 新增話題成功！');
  }

  handleImportTxt() {
    const raw = this.textareaImport.value.trim();
    if (!raw) { alert('請先貼入 TXT 內容！'); return; }
    const cnt = this.bank.importFromTxt(raw);
    this.textareaImport.value = '';
    this.updateCategoryDropdowns();
    this.renderTopicsTable();
    alert(`✅ 成功匯入 ${cnt} 題話題！`);
  }

  handleDownloadTxt() {
    const content = this.bank.exportToTxt();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DualBear_雙熊接木瓜話題庫_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  renderClosing() {
    const c = CLOSING_CARDS[this.closingIdx];
    this.closingTitle.textContent = c.title;
    this.closingText.textContent = c.text;
    this.closingCounter.textContent = `${this.closingIdx + 1} / ${CLOSING_CARDS.length}`;
  }

  copyResult() {
    const text = `【雙熊接木瓜】得了 ${this.score} 分，稱號「${this.rankFor(this.score)}」！黃木瓜 ${this.yellowCaught}、青木瓜 ${this.greenCaught}、黃金 ${this.goldCaught} 顆，最高連擊 ${this.bestStreak} 顆！`;
    const fb = document.getElementById('copyFeedback');
    const done = () => { fb.textContent = '戰績已複製！'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => { fb.textContent = text; });
    } else {
      fb.textContent = text;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    window.app = new CatchPapayaApp();
  } catch (err) {
    console.error('[CatchPapayaApp] 初始化失敗:', err);
  }
});
