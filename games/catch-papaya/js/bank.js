/**
 * 《雙熊接木瓜》話題卡題庫管理模組
 */
import { DEFAULT_TOPICS } from './topics.js';

export class TopicBank {
  constructor() {
    this.storageKey = 'dualbear_papaya_topics_v2';
    this.checkedKey = 'dualbear_papaya_checked_v2';
    this.modeKey = 'dualbear_papaya_topic_mode_v1';
    this.seqKey = 'dualbear_papaya_topic_seq_v1';

    this.topics = this.loadTopics();
    this.checkedIds = this.loadCheckedIds();
    this.mode = localStorage.getItem(this.modeKey) || 'random';
    this.seqIndex = parseInt(localStorage.getItem(this.seqKey) || '0', 10) || 0;
  }

  loadTopics() {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_TOPICS));
  }

  saveTopics() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.topics));
    } catch (e) {}
  }

  loadCheckedIds() {
    try {
      const saved = localStorage.getItem(this.checkedKey);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return this.topics.map(t => t.id);
  }

  saveCheckedIds() {
    try {
      localStorage.setItem(this.checkedKey, JSON.stringify(this.checkedIds));
    } catch (e) {}
  }

  setMode(mode) {
    this.mode = mode;
    try {
      localStorage.setItem(this.modeKey, mode);
    } catch (e) {}
  }

  toggleCheck(id) {
    if (this.checkedIds.includes(id)) {
      this.checkedIds = this.checkedIds.filter(x => x !== id);
    } else {
      this.checkedIds.push(id);
    }
    this.saveCheckedIds();
  }

  checkAll(filtered = null) {
    const target = filtered || this.topics;
    const ids = target.map(t => t.id);
    this.checkedIds = Array.from(new Set([...this.checkedIds, ...ids]));
    this.saveCheckedIds();
  }

  uncheckAll(filtered = null) {
    if (!filtered) {
      this.checkedIds = [];
    } else {
      const removeIds = new Set(filtered.map(t => t.id));
      this.checkedIds = this.checkedIds.filter(id => !removeIds.has(id));
    }
    this.saveCheckedIds();
  }

  addTopic(category, text) {
    const id = 'custom_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const item = {
      id,
      category: (category || '自訂話題').trim(),
      text: text.trim()
    };
    this.topics.unshift(item);
    this.checkedIds.push(id);
    this.saveTopics();
    this.saveCheckedIds();
    return item;
  }

  deleteTopic(id) {
    this.topics = this.topics.filter(t => t.id !== id);
    this.checkedIds = this.checkedIds.filter(x => x !== id);
    this.saveTopics();
    this.saveCheckedIds();
  }

  resetToDefault() {
    this.topics = JSON.parse(JSON.stringify(DEFAULT_TOPICS));
    this.checkedIds = this.topics.map(t => t.id);
    this.saveTopics();
    this.saveCheckedIds();
  }

  getActivePool(targetCategory = null) {
    let pool = this.topics;
    if (this.mode === 'checked_only') {
      const set = new Set(this.checkedIds);
      pool = pool.filter(t => set.has(t.id));
    }
    if (targetCategory && targetCategory !== 'ALL') {
      const catFiltered = pool.filter(t => t.category === targetCategory);
      if (catFiltered.length > 0) pool = catFiltered;
    }
    return pool.length > 0 ? pool : this.topics;
  }

  nextTopic(targetCategory = null) {
    const pool = this.getActivePool(targetCategory);
    if (pool.length === 0) return null;

    if (this.mode === 'sequential') {
      if (this.seqIndex >= pool.length) this.seqIndex = 0;
      const item = pool[this.seqIndex];
      this.seqIndex = (this.seqIndex + 1) % pool.length;
      try {
        localStorage.setItem(this.seqKey, String(this.seqIndex));
      } catch (e) {}
      return item;
    }

    return pool[Math.floor(Math.random() * pool.length)];
  }

  exportToTxt() {
    return this.topics.map(t => `${t.category} | ${t.text}`).join('\n');
  }

  importFromTxt(raw) {
    const lines = raw.split('\n');
    let added = 0;
    const now = Date.now();
    lines.forEach((line, idx) => {
      const parts = line.split('|').map(p => p.trim());
      if (parts.length >= 2 && parts[1]) {
        const id = `import_${now}_${idx}`;
        this.topics.push({ id, category: parts[0] || '自訂話題', text: parts[1] });
        this.checkedIds.push(id);
        added++;
      }
    });
    if (added > 0) {
      this.saveTopics();
      this.saveCheckedIds();
    }
    return added;
  }
}
