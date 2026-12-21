/**
 * 《限時炸彈 & 終極密碼》主控制器 (PassTheBombApp)
 * 支援限時炸彈傳機、終極密碼猜數、玩家名單抽籤與計分、題庫管理、黃金四要素規則說明
 */
import { SoundFx } from './sound.js';
import { QuestionBank } from './bank.js';
import { DEFAULT_PENALTIES } from './questions.js';

class PassTheBombApp {
  constructor() {
    this.sound = new SoundFx();
    this.bank = new QuestionBank();

    // 遊戲狀態
    this.currentMode = 'bomb'; // 'bomb' or 'code'
    this.bombState = 'idle'; // 'idle' | 'ticking' | 'exploded'
    this.bombTimeout = null;
    this.tickTimeout = null;
    this.bombStartTime = 0;
    this.bombTotalMs = 0;

    this.passCount = 0;
    this.roundCount = 0;
    this.currentQuestion = null;
    this.playCategory = 'ALL';
    this.selectedCategory = 'ALL';
    this.autoNextOnPassKey = 'dualbear_bomb_auto_next_v1';
    this.autoNextOnPass = localStorage.getItem(this.autoNextOnPassKey) === 'true';
    this.showExampleKey = 'dualbear_bomb_show_example_v2';
    this.showExample = localStorage.getItem(this.showExampleKey) === 'true';
    this.penaltiesStorageKey = 'dualbear_bomb_penalties_v1';
    this.penalties = this.loadPenalties();

    // 終極密碼狀態
    this.codeMaxLimit = 100;
    this.codeMin = 1;
    this.codeMax = 100;
    this.secretNumber = 50;
    this.codeHistory = [];

    // 結語輪播卡片資料 (主持人引導專區：拆分為限時炸彈與終極密碼兩個獨立部分)
    this.closingCards = [
      {
        title: "🕊️ 恩典接納篇：在壓力與歡笑中彼此扶持（適合輕鬆溫馨、新朋友多）",
        bombText: "「腓立比書 4:6 說：應當一無掛慮，只要凡事藉著禱告、祈求和感謝，將你們所要的告訴神。」炸彈倒數的滴答聲總讓人心跳加速、腦袋一片空白，但正是在這些手忙腳亂的爆笑瞬間，我們卸下了包袱。願我們在生活面對壓力時，也記得身邊有這群一起歡笑、彼此代禱的夥伴！",
        codeText: "在終極密碼裡，每一次猜數字都像是在未知中前行，越接近密碼越讓人緊張。但只要有夥伴在旁一起加油打氣，再小的安全區間也能充滿笑聲。願我們在生活中遇到未知的挑戰時，都能彼此扶持、經歷從神而來的平安！"
      },
      {
        title: "⚡ 反應與突破篇：勇敢跨出第一步的勇氣（適合熱鬧互相吐槽後）",
        bombText: "在限時炸彈裡，沒有標準答案，只要勇敢說出腦海中的第一個想法就能順利傳下去！很多時候在工作或人際關係中，我們常因為害怕說錯而不敢跨出第一步。今晚的遊戲提醒我們：真誠的表達遠比完美的答案更珍貴！",
        codeText: "在終極密碼裡，每次喊出數字都是在未知中邁出一步，就算不小心踩中密碼也沒關係，反而帶來全場最棒的笑聲！願我們在生命中也能保有這份不怕犯錯、勇敢嘗試的勇氣！"
      },
      {
        title: "🧭 智慧界線篇：在未知中尋得平安與節制（適合探討信仰生活）",
        bombText: "限時炸彈不知何時會引爆，提醒我們珍惜當下、把握每一次開口與傳遞的機會。生活中的許多時間點我們無法預測，但可以把明天交託給神，專注活好每一個今天。",
        codeText: "終極密碼的區間越縮越小，每一步都需要更多的專注與智慧。我們的人生也常面臨各種選擇與界線，願神賜給我們敏銳的心與平安，在每個關鍵時刻都能做出合神心意的決定，避開生命中的地雷與試探。"
      },
      {
        title: "🙏 祝福短禱篇：為今晚的喜樂與平安感恩（適合想快速收尾直接禱告）",
        bombText: "親愛的天父，感謝祢賜給我們今晚限時炸彈的歡笑時光，讓緊張的倒數成為彼此敞開、拉近距離的橋樑。求祢保守每位夥伴接下來的生活與工作，在忙碌中仍有從祢而來的平安與喜樂。阿們！",
        codeText: "親愛的天父，感謝祢讓我們在終極密碼的互動中一起歡笑、彼此認識。求祢帶領我們在人生的每一個區間與選擇裡，都看見祢的引導與同在，賜給我們充滿盼望與喜樂的一週。阿們！"
      }
    ];
    this.cardIndex = 0;

    this.initDOM();
    this.bindEvents();
    this.updateCategoryDropdowns();
    this.selectPassBehavior.value = String(this.autoNextOnPass);
    this.selectAutoNextOnPass.value = String(this.autoNextOnPass);
    this.updateExampleVisibility();
    this.renderPenaltiesList();
    this.loadNextQuestion(false);
    this.initSecretCode(100);
    this.renderClosingCard();
  }

  initDOM() {
    // 導航與音效
    this.btnSoundToggle = document.getElementById('btnSoundToggle');
    this.soundIcon = document.getElementById('soundIcon');
    this.btnOpenBank = document.getElementById('btnOpenBank');
    this.btnOpenHelp = document.getElementById('btnOpenHelp');

    // 狀態列
    this.passCountDisplay = document.getElementById('passCountDisplay');
    this.roundCountDisplay = document.getElementById('roundCountDisplay');
    this.selectPlayCategory = document.getElementById('selectPlayCategory');
    this.selectBombDuration = document.getElementById('selectBombDuration');
    this.selectShowExample = document.getElementById('selectShowExample');
    this.selectPassBehavior = document.getElementById('selectPassBehavior');

    // 模式切換
    this.btnModeBomb = document.getElementById('btnModeBomb');
    this.btnModeCode = document.getElementById('btnModeCode');
    this.bombStageArea = document.getElementById('bombStageArea');
    this.codeStageArea = document.getElementById('codeStageArea');
    this.bombControlsBar = document.getElementById('bombControlsBar');

    // 限時炸彈舞台
    this.bombOrb = document.getElementById('bombOrb');
    this.bombEmoji = document.getElementById('bombEmoji');
    this.bombStatusText = document.getElementById('bombStatusText');
    this.categoryBadge = document.getElementById('categoryBadge');
    this.promptDisplay = document.getElementById('promptDisplay');
    this.exampleDisplay = document.getElementById('exampleDisplay');

    // 底部操作鈕
    this.btnNextQuestion = document.getElementById('btnNextQuestion');
    this.btnMainBombAction = document.getElementById('btnMainBombAction');
    this.mainActionIcon = document.getElementById('mainActionIcon');
    this.mainActionText = document.getElementById('mainActionText');
    this.btnStopBomb = document.getElementById('btnStopBomb');

    // 終極密碼舞台
    this.rangePresetBtns = document.querySelectorAll('.range-preset-btn[data-max]');
    this.btnResetCode = document.getElementById('btnResetCode');
    this.codeMinDisplay = document.getElementById('codeMinDisplay');
    this.codeMaxDisplay = document.getElementById('codeMaxDisplay');
    this.codeHintMsg = document.getElementById('codeHintMsg');
    this.codeInputForm = document.getElementById('codeInputForm');
    this.inputGuessNumber = document.getElementById('inputGuessNumber');
    this.codeHistoryBar = document.getElementById('codeHistoryBar');

    // 爆炸覆蓋面板
    this.explosionOverlay = document.getElementById('explosionOverlay');
    this.explosionVictimText = document.getElementById('explosionVictimText');
    this.penaltyText = document.getElementById('penaltyText');
    this.btnDrawPenalty = document.getElementById('btnDrawPenalty');
    this.btnNextRound = document.getElementById('btnNextRound');

    // 彈窗 2：題庫管理
    this.modalBank = document.getElementById('modalBank');
    this.bankTabBtns = document.querySelectorAll('.bank-tab-btn');
    this.bankTabPanes = document.querySelectorAll('.bank-tab-pane');
    this.selectPlayMode = document.getElementById('selectPlayMode');
    this.selectAutoNextOnPass = document.getElementById('selectAutoNextOnPass');
    this.bankCount = document.getElementById('bankCount');
    this.btnCheckAll = document.getElementById('btnCheckAll');
    this.btnUncheckAll = document.getElementById('btnUncheckAll');
    this.btnResetDefault = document.getElementById('btnResetDefault');
    this.btnToggleAddPanel = document.getElementById('btnToggleAddPanel');
    this.btnToggleIOPanel = document.getElementById('btnToggleIOPanel');
    this.panelAddQuestion = document.getElementById('panelAddQuestion');
    this.panelIOQuestion = document.getElementById('panelIOQuestion');
    this.selectCategoryFilter = document.getElementById('selectCategoryFilter');
    this.questionsTableBody = document.getElementById('questionsTableBody');
    this.inputNewCategory = document.getElementById('inputNewCategory');
    this.inputNewPrompt = document.getElementById('inputNewPrompt');
    this.inputNewExample = document.getElementById('inputNewExample');
    this.btnSaveNewQuestion = document.getElementById('btnSaveNewQuestion');
    this.textareaImport = document.getElementById('textareaImport');
    this.btnExecuteImport = document.getElementById('btnExecuteImport');
    this.btnDownloadTxt = document.getElementById('btnDownloadTxt');
    this.penaltyCount = document.getElementById('penaltyCount');
    this.inputNewPenalty = document.getElementById('inputNewPenalty');
    this.btnAddPenalty = document.getElementById('btnAddPenalty');
    this.btnResetPenalties = document.getElementById('btnResetPenalties');
    this.penaltiesListWrap = document.getElementById('penaltiesListWrap');

    // 彈窗 3：規則與結語
    this.modalHelp = document.getElementById('modalHelp');
    this.closingCardTitle = document.getElementById('closingCardTitle');
    this.closingCardBombText = document.getElementById('closingCardBombText');
    this.closingCardCodeText = document.getElementById('closingCardCodeText');
    this.closingCardCounter = document.getElementById('closingCardCounter');
    this.btnPrevCard = document.getElementById('btnPrevCard');
    this.btnNextCard = document.getElementById('btnNextCard');
  }

  bindEvents() {
    // 音效開關
    this.btnSoundToggle.addEventListener('click', () => {
      this.sound.setEnabled(!this.sound.enabled);
      this.soundIcon.textContent = this.sound.enabled ? '🔊' : '🔇';
      this.sound.playTap();
    });

    // 彈窗開關
    this.btnOpenBank.addEventListener('click', () => {
      this.selectPlayMode.value = this.bank.mode;
      this.updateCategoryDropdowns();
      this.renderBankTable();
      this.renderPenaltiesList();
      this.modalBank.classList.add('open');
      this.sound.playTap();
    });

    this.btnOpenHelp.addEventListener('click', () => {
      this.modalHelp.classList.add('open');
      this.sound.playTap();
    });

    document.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-close');
        document.getElementById(id)?.classList.remove('open');
        this.sound.playTap();
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          backdrop.classList.remove('open');
        }
      });
    });

    // 模式切換
    this.btnModeBomb.addEventListener('click', () => this.switchMode('bomb'));
    this.btnModeCode.addEventListener('click', () => this.switchMode('code'));

    // 分類切換
    this.selectPlayCategory.addEventListener('change', (e) => {
      this.playCategory = e.target.value;
      this.loadNextQuestion(true);
    });

    // 上方舉例與傳遞換題下拉選單
    this.selectShowExample.addEventListener('change', (e) => {
      this.showExample = e.target.value === 'true';
      try {
        localStorage.setItem(this.showExampleKey, String(this.showExample));
      } catch (err) {}
      this.updateExampleVisibility();
    this.renderPenaltiesList();
      this.sound.playTap();
    });
    this.selectPassBehavior.addEventListener('change', (e) => {
      this.autoNextOnPass = e.target.value === 'true';
      this.selectAutoNextOnPass.value = String(this.autoNextOnPass);
      try {
        localStorage.setItem(this.autoNextOnPassKey, String(this.autoNextOnPass));
      } catch (err) {}
      this.sound.playTap();
    });

    // 限時炸彈操作
    this.btnMainBombAction.addEventListener('click', () => this.handleMainBombAction());
    this.btnNextQuestion.addEventListener('click', () => {
      this.loadNextQuestion(true);
    });
    this.btnStopBomb.addEventListener('click', () => this.stopBomb(false));

    // 爆炸面板
    this.btnDrawPenalty.addEventListener('click', () => this.drawRandomPenalty());
    this.btnNextRound.addEventListener('click', () => this.resetAfterExplosion());

    // 終極密碼操作
    this.rangePresetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const max = parseInt(btn.getAttribute('data-max'), 10);
        this.rangePresetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.initSecretCode(max);
        this.sound.playTap();
      });
    });

    this.btnResetCode.addEventListener('click', () => {
      this.initSecretCode(this.codeMaxLimit);
      this.sound.playTap();
    });

    this.codeInputForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleCodeGuess();
    });

    // 題庫管理分頁
    this.bankTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-tab');
        this.bankTabBtns.forEach(b => b.classList.remove('active'));
        this.bankTabPanes.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(targetId)?.classList.add('active');
        this.sound.playTap();
      });
    });

    this.selectPlayMode.addEventListener('change', (e) => {
      this.bank.setMode(e.target.value);
      this.sound.playTap();
    });

    this.selectAutoNextOnPass.addEventListener('change', (e) => {
      this.autoNextOnPass = e.target.value === 'true';
      this.selectPassBehavior.value = String(this.autoNextOnPass);
      try {
        localStorage.setItem(this.autoNextOnPassKey, String(this.autoNextOnPass));
      } catch (err) {}
      this.sound.playTap();
    });

    this.selectCategoryFilter.addEventListener('change', (e) => {
      this.selectedCategory = e.target.value;
      this.renderBankTable();
    });

    this.btnCheckAll.addEventListener('click', () => {
      this.bank.checkAll(this.getFilteredQuestions());
      this.renderBankTable();
      this.sound.playTap();
    });

    this.btnUncheckAll.addEventListener('click', () => {
      this.bank.uncheckAll(this.getFilteredQuestions());
      this.renderBankTable();
      this.sound.playTap();
    });

    this.btnResetDefault.addEventListener('click', () => {
      if (confirm('確定要重設回原廠 300 題題庫嗎？（自訂題目將會清除）')) {
        this.bank.resetToDefault();
        this.updateCategoryDropdowns();
        this.renderBankTable();
        this.sound.playTap();
      }
    });

    this.btnToggleAddPanel.addEventListener('click', () => {
      const opening = this.panelAddQuestion.classList.contains('is-hidden');
      this.panelAddQuestion.classList.toggle('is-hidden', !opening);
      this.btnToggleAddPanel.classList.toggle('is-active', opening);
      if (opening) {
        this.panelIOQuestion.classList.add('is-hidden');
        this.btnToggleIOPanel.classList.remove('is-active');
      }
      this.sound.playTap();
    });

    this.btnToggleIOPanel.addEventListener('click', () => {
      const opening = this.panelIOQuestion.classList.contains('is-hidden');
      this.panelIOQuestion.classList.toggle('is-hidden', !opening);
      this.btnToggleIOPanel.classList.toggle('is-active', opening);
      if (opening) {
        this.panelAddQuestion.classList.add('is-hidden');
        this.btnToggleAddPanel.classList.remove('is-active');
      }
      this.sound.playTap();
    });

    this.btnSaveNewQuestion.addEventListener('click', () => this.handleSaveNewQuestion());
    this.btnExecuteImport.addEventListener('click', () => this.handleImportTxt());
    this.btnDownloadTxt.addEventListener('click', () => this.handleDownloadTxt());

    this.btnAddPenalty.addEventListener('click', () => this.addPenalty());
    this.inputNewPenalty.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.addPenalty();
      }
    });
    this.btnResetPenalties.addEventListener('click', () => {
      if (confirm('確定要恢復預設的 12 則趣味懲罰嗎？')) {
        this.penalties = [...DEFAULT_PENALTIES];
        this.savePenalties();
        this.renderPenaltiesList();
        this.sound.playTap();
      }
    });

    // 結語輪播
    this.btnPrevCard.addEventListener('click', () => {
      this.cardIndex = (this.cardIndex - 1 + this.closingCards.length) % this.closingCards.length;
      this.renderClosingCard();
      this.sound.playTap();
    });

    this.btnNextCard.addEventListener('click', () => {
      this.cardIndex = (this.cardIndex + 1) % this.closingCards.length;
      this.renderClosingCard();
      this.sound.playTap();
    });
  }

  switchMode(mode) {
    if (this.bombState === 'ticking') {
      this.stopBomb(false);
    }
    this.currentMode = mode;
    this.explosionOverlay.classList.remove('open');

    if (mode === 'bomb') {
      this.btnModeBomb.classList.add('active');
      this.btnModeCode.classList.remove('active');
      this.bombStageArea.classList.add('active');
      this.codeStageArea.classList.remove('active');
      this.bombControlsBar.classList.remove('hidden-bar');
    } else {
      this.btnModeCode.classList.add('active');
      this.btnModeBomb.classList.remove('active');
      this.codeStageArea.classList.add('active');
      this.bombStageArea.classList.remove('active');
      this.bombControlsBar.classList.add('hidden-bar');
    }
    this.sound.playTap();
  }

  updateExampleVisibility() {
    this.exampleDisplay.classList.toggle('is-hidden', !this.showExample);
    if (this.selectShowExample) {
      this.selectShowExample.value = String(this.showExample);
    }
  }

  loadNextQuestion(playSound = true) {
    this.currentQuestion = this.bank.nextQuestion(this.playCategory);
    if (!this.currentQuestion) return;

    this.roundCount += 1;
    this.roundCountDisplay.textContent = this.roundCount;
    this.categoryBadge.textContent = `分類：${this.currentQuestion.category}`;
    this.promptDisplay.textContent = this.currentQuestion.prompt;
    this.exampleDisplay.textContent = this.currentQuestion.example || '';

    if (playSound) {
      this.sound.playTap();
    }
  }

  handleMainBombAction() {
    if (this.bombState === 'idle') {
      this.startBomb();
    } else if (this.bombState === 'ticking') {
      this.passBombToNext();
    }
  }

  startBomb() {
    this.sound.unlock();
    this.bombState = 'ticking';
    this.passCount = 0;
    this.passCountDisplay.textContent = '0';

    // 計算隨機隱藏引爆秒數
    const [minS, maxS] = this.selectBombDuration.value.split('-').map(Number);
    const randomSec = minS + Math.random() * (maxS - minS);
    this.bombTotalMs = Math.round(randomSec * 1000);
    this.bombStartTime = Date.now();

    // 更新 UI 狀態
    this.bombOrb.classList.remove('state-idle', 'state-exploded', 'state-urgent');
    this.bombOrb.classList.add('state-ticking');
    this.bombEmoji.textContent = '💣';
    this.bombStatusText.textContent = '倒數中！';

    this.btnMainBombAction.classList.remove('state-ready');
    this.btnMainBombAction.classList.add('state-running');
    this.mainActionIcon.textContent = '⚡';
    this.mainActionText.textContent = '傳給下一位！';

    this.sound.playPass();
    this.scheduleNextTick();

    clearTimeout(this.bombTimeout);
    this.bombTimeout = setTimeout(() => {
      this.triggerExplosion();
    }, this.bombTotalMs);
  }

  scheduleNextTick() {
    if (this.bombState !== 'ticking') return;

    const elapsed = Date.now() - this.bombStartTime;
    const progress = Math.min(1, elapsed / this.bombTotalMs);

    if (progress > 0.65) {
      this.bombOrb.classList.remove('state-ticking');
      this.bombOrb.classList.add('state-urgent');
      this.bombStatusText.textContent = '快爆了！';
    }

    this.sound.playTick(progress);

    // 間隔由 720ms 隨進度加速至 140ms
    const nextInterval = Math.max(140, Math.round(720 - progress * 580));
    clearTimeout(this.tickTimeout);
    this.tickTimeout = setTimeout(() => this.scheduleNextTick(), nextInterval);
  }

  passBombToNext() {
    this.passCount += 1;
    this.passCountDisplay.textContent = this.passCount;
    this.sound.playPass();

    if (this.autoNextOnPass) {
      this.loadNextQuestion(false);
    }
  }

  stopBomb(isExplosion = false) {
    clearTimeout(this.bombTimeout);
    clearTimeout(this.tickTimeout);
    this.bombState = isExplosion ? 'exploded' : 'idle';

    this.bombOrb.classList.remove('state-ticking', 'state-urgent', 'state-exploded');
    if (isExplosion) {
      this.bombOrb.classList.add('state-exploded');
      this.bombEmoji.textContent = '💥';
      this.bombStatusText.textContent = 'BOOM！';
    } else {
      this.bombOrb.classList.add('state-idle');
      this.bombEmoji.textContent = '💣';
      this.bombStatusText.textContent = '準備點燃';
      this.sound.playTap();
    }

    this.btnMainBombAction.classList.remove('state-running');
    this.btnMainBombAction.classList.add('state-ready');
    this.mainActionIcon.textContent = '🔥';
    this.mainActionText.textContent = '點燃炸彈！';
  }

  triggerExplosion() {
    this.stopBomb(true);
    this.sound.playBoom();

    this.explosionVictimText.textContent = '手拿炸彈的朋友接受小挑戰！💥';
    this.penaltyText.textContent = '點擊下方按鈕抽取現場懲罰！';
    this.explosionOverlay.classList.add('open');
  }

  drawRandomPenalty() {
    if (!this.penalties || this.penalties.length === 0) {
      this.penaltyText.textContent = '目前沒有懲罰題目，請到「⚙️ 題庫 ➔ 💥 懲罰」新增或恢復預設！';
      this.sound.playTap();
      return;
    }
    const idx = Math.floor(Math.random() * this.penalties.length);
    this.penaltyText.textContent = this.penalties[idx];
    this.sound.playWin();
  }

  loadPenalties() {
    try {
      const saved = localStorage.getItem(this.penaltiesStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [...DEFAULT_PENALTIES];
  }

  savePenalties() {
    try {
      localStorage.setItem(this.penaltiesStorageKey, JSON.stringify(this.penalties));
    } catch (e) {}
  }

  addPenalty() {
    const text = this.inputNewPenalty.value.trim();
    if (!text) return;
    this.penalties.push(text);
    this.inputNewPenalty.value = '';
    this.savePenalties();
    this.renderPenaltiesList();
    this.sound.playTap();
  }

  renderPenaltiesList() {
    if (!this.penaltiesListWrap) return;
    if (this.penaltyCount) this.penaltyCount.textContent = this.penalties.length;
    if (this.penalties.length === 0) {
      this.penaltiesListWrap.innerHTML = '<div class="cell-hint">目前沒有懲罰題目，請在上方輸入新增或點擊「🔄 預設」。</div>';
      return;
    }
    this.penaltiesListWrap.innerHTML = this.penalties.map((text, idx) => `
      <div class="penalty-item-row">
        <span class="penalty-item-idx">${idx + 1}.</span>
        <textarea class="penalty-edit-input" data-p-idx="${idx}" rows="2" maxlength="80">${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
        <button type="button" class="btn-del-penalty" data-del-p="${idx}" title="刪除這則懲罰">🗑️</button>
      </div>
    `).join('');

    this.penaltiesListWrap.querySelectorAll('.penalty-edit-input').forEach(input => {
      const saveEdit = () => {
        const idx = parseInt(input.getAttribute('data-p-idx'), 10);
        const val = input.value.trim();
        if (val) {
          this.penalties[idx] = val;
          this.savePenalties();
        } else {
          input.value = this.penalties[idx];
        }
      };
      input.addEventListener('change', saveEdit);
    });

    this.penaltiesListWrap.querySelectorAll('[data-del-p]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-del-p'), 10);
        this.penalties.splice(idx, 1);
        this.savePenalties();
        this.renderPenaltiesList();
        this.sound.playTap();
      });
    });
  }

  resetAfterExplosion() {
    this.explosionOverlay.classList.remove('open');
    this.bombState = 'idle';
    this.bombOrb.classList.remove('state-exploded');
    this.bombOrb.classList.add('state-idle');
    this.bombEmoji.textContent = '💣';
    this.bombStatusText.textContent = '準備點燃';

    if (this.currentMode === 'bomb') {
      this.loadNextQuestion(true);
    } else {
      this.initSecretCode(this.codeMaxLimit);
      this.sound.playTap();
    }
  }

  // ==========================================
  // 終極密碼模式邏輯
  // ==========================================
  initSecretCode(maxLimit) {
    this.codeMaxLimit = maxLimit;
    this.codeMin = 1;
    this.codeMax = maxLimit;
    // 密碼產生於嚴格開區間 (2 ~ maxLimit - 1)，確保不落在邊界
    this.secretNumber = Math.floor(Math.random() * (maxLimit - 2)) + 2;
    this.codeHistory = [];

    this.codeMinDisplay.textContent = this.codeMin;
    this.codeMaxDisplay.textContent = this.codeMax;
    this.codeHintMsg.textContent = `請輸入 ${this.codeMin} ~ ${this.codeMax} 之間的數字避開炸彈！`;
    this.inputGuessNumber.value = '';
    this.codeHistoryBar.innerHTML = '';
  }

  handleCodeGuess() {
    const val = parseInt(this.inputGuessNumber.value, 10);
    if (Number.isNaN(val) || val <= this.codeMin || val >= this.codeMax) {
      this.codeHintMsg.textContent = `⚠️ 請輸入大於 ${this.codeMin} 且小於 ${this.codeMax} 的數字（不可重複猜邊界）！`;
      this.sound.playTap();
      return;
    }

    this.inputGuessNumber.value = '';

    if (val === this.secretNumber) {
      this.sound.playBoom();
      this.explosionVictimText.textContent = `💥 命中終極密碼「${this.secretNumber}」！踩中密碼的朋友接受小挑戰！`;
      this.penaltyText.textContent = '點擊下方按鈕抽取現場懲罰！';
      this.explosionOverlay.classList.add('open');
      return;
    }

    if (val < this.secretNumber) {
      this.codeMin = val;
    } else {
      this.codeMax = val;
    }

    this.codeHistory.unshift(val);
    if (this.codeHistory.length > 8) this.codeHistory.pop();

    this.codeMinDisplay.textContent = this.codeMin;
    this.codeMaxDisplay.textContent = this.codeMax;
    this.codeHintMsg.textContent = `安全過關！新安全區間：${this.codeMin} ~ ${this.codeMax}`;
    this.codeHistoryBar.innerHTML = this.codeHistory.map(n => `<span class="history-chip">${n}</span>`).join('');
    this.sound.playPass();
  }

  // ==========================================
  // 題庫管理與規則輪播
  // ==========================================
  updateCategoryDropdowns() {
    const categories = Array.from(new Set(this.bank.questions.map(q => q.category))).filter(Boolean);

    const prevFilter = this.selectedCategory || 'ALL';
    let filterHtml = `<option value="ALL">🌐 全部分類 (${this.bank.questions.length} 題)</option>`;
    categories.forEach(cat => {
      const count = this.bank.questions.filter(q => q.category === cat).length;
      filterHtml += `<option value="${cat}">${cat} (${count} 題)</option>`;
    });
    this.selectCategoryFilter.innerHTML = filterHtml;
    this.selectCategoryFilter.value = categories.includes(prevFilter) ? prevFilter : 'ALL';
    this.selectedCategory = this.selectCategoryFilter.value;

    const prevPlay = this.playCategory || 'ALL';
    let playHtml = `<option value="ALL">🌐 全部分類 (${this.bank.questions.length} 題)</option>`;
    categories.forEach(cat => {
      const count = this.bank.questions.filter(q => q.category === cat).length;
      playHtml += `<option value="${cat}">🎯 ${cat} (${count} 題)</option>`;
    });
    this.selectPlayCategory.innerHTML = playHtml;
    this.selectPlayCategory.value = categories.includes(prevPlay) ? prevPlay : 'ALL';
    this.playCategory = this.selectPlayCategory.value;
  }

  getFilteredQuestions() {
    if (!this.selectedCategory || this.selectedCategory === 'ALL') {
      return this.bank.questions;
    }
    return this.bank.questions.filter(q => q.category === this.selectedCategory);
  }

  renderBankTable() {
    const checkedSet = new Set(this.bank.checkedIds);
    const filtered = this.getFilteredQuestions();
    if (this.bankCount) this.bankCount.textContent = this.bank.questions.length;
    const badge = document.getElementById('bombListCountBadge');
    if (badge) badge.textContent = `已勾選 ${this.bank.checkedIds.length} 題`;

    if (filtered.length === 0) {
      this.questionsTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="cell-center">此分類目前沒有題目，請新增或切換分類！</td>
        </tr>
      `;
      return;
    }

    this.questionsTableBody.innerHTML = filtered.map((q, idx) => `
      <tr>
        <td class="cell-index">${idx + 1}</td>
        <td class="cell-center">
          <input type="checkbox" data-id="${q.id}" ${checkedSet.has(q.id) ? 'checked' : ''}>
        </td>
        <td class="cell-category">${q.category}</td>
        <td><strong>${q.prompt}</strong> <span class="cell-hint">${q.example ? `(${q.example})` : ''}</span></td>
        <td class="cell-center">
          <button class="btn-icon-nav" data-del-id="${q.id}">🗑️</button>
        </td>
      </tr>
    `).join('');

    this.questionsTableBody.querySelectorAll('input[type="checkbox"]').forEach(box => {
      box.addEventListener('change', (e) => {
        this.bank.toggleCheck(e.target.getAttribute('data-id'));
      });
    });

    this.questionsTableBody.querySelectorAll('button[data-del-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.bank.deleteQuestion(btn.getAttribute('data-del-id'));
        this.updateCategoryDropdowns();
        this.renderBankTable();
        this.sound.playTap();
      });
    });
  }

  handleSaveNewQuestion() {
    const cat = this.inputNewCategory.value.trim() || '自訂題目';
    const prompt = this.inputNewPrompt.value.trim();
    const example = this.inputNewExample.value.trim();

    if (!prompt) {
      alert('請輸入題目內容！');
      return;
    }

    this.bank.addQuestion(cat, prompt, example);
    this.inputNewPrompt.value = '';
    this.inputNewExample.value = '';
    this.updateCategoryDropdowns();
    this.renderBankTable();
    this.sound.playTap();
    alert('✅ 新增題目成功！');
  }

  handleImportTxt() {
    const text = this.textareaImport.value.trim();
    if (!text) {
      alert('請先貼入 TXT 內容！');
      return;
    }
    const count = this.bank.importFromTxt(text);
    this.textareaImport.value = '';
    this.updateCategoryDropdowns();
    this.renderBankTable();
    this.sound.playTap();
    alert(`✅ 成功匯入 ${count} 題！`);
  }

  handleDownloadTxt() {
    const content = this.bank.exportToTxt();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DualBear_限時炸彈題庫_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    this.sound.playTap();
  }

  renderClosingCard() {
    const card = this.closingCards[this.cardIndex];
    this.closingCardTitle.textContent = card.title;
    this.closingCardBombText.textContent = card.bombText;
    this.closingCardCodeText.textContent = card.codeText;
    this.closingCardCounter.textContent = `${this.cardIndex + 1} / ${this.closingCards.length}`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    window.app = new PassTheBombApp();
  } catch (err) {
    console.error('[PassTheBombApp] 初始化失敗:', err);
  }
});
