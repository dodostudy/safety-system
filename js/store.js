// ============================================================
// store.js — 통합 데이터 저장소 (LocalStorage + IndexedDB)
// ============================================================

const Store = {
  // --- LocalStorage (프로젝트, 인원, 공정, 위험성평가, TBM) ---

  _getAll(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch { return []; }
  },

  _setAll(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  },

  _get(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || null;
    } catch { return null; }
  },

  _set(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  },

  // --- 프로젝트 ---
  getProject() {
    return this._get('project') || {
      공사명: '', 발주처: '', 발주처부서: '', 도급업체: '',
      공사기간_시작: '', 공사기간_종료: '', 공사일수: 0,
      도급금액: 0, 재료비_지입: 0, 재료비_사급: 0,
      직접노무비: 0, 간접노무비: 0, 안전관리비: 0,
      작업장소: '', 공사목적: '', 관련설비: '',
      안전보건목표: ''
    };
  },
  saveProject(data) { this._set('project', data); },

  // --- 인원 ---
  getPersons() { return this._getAll('persons'); },
  savePersons(data) { this._setAll('persons', data); },
  addPerson(person) {
    const persons = this.getPersons();
    person.id = person.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    persons.push(person);
    this.savePersons(persons);
    return person;
  },
  updatePerson(id, updates) {
    const persons = this.getPersons();
    const idx = persons.findIndex(p => p.id === id);
    if (idx !== -1) { Object.assign(persons[idx], updates); this.savePersons(persons); }
  },
  deletePerson(id) {
    this.savePersons(this.getPersons().filter(p => p.id !== id));
  },

  // --- 공정(작업) ---
  getWorks() { return this._getAll('works'); },
  saveWorks(data) { this._setAll('works', data); },
  addWork(work) {
    const works = this.getWorks();
    work.id = work.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (!work.장비) work.장비 = [];
    if (!work.보호구) work.보호구 = [];
    if (!work.안전허가) work.안전허가 = [];
    works.push(work);
    this.saveWorks(works);
    return work;
  },
  updateWork(id, updates) {
    const works = this.getWorks();
    const idx = works.findIndex(w => w.id === id);
    if (idx !== -1) { Object.assign(works[idx], updates); this.saveWorks(works); }
  },
  deleteWork(id) {
    this.saveWorks(this.getWorks().filter(w => w.id !== id));
    // 연관 위험성평가도 삭제
    this.saveRisks(this.getRisks().filter(r => r.workId !== id));
  },

  // --- 위험성평가 ---
  getRisks() { return this._getAll('risks'); },
  saveRisks(data) { this._setAll('risks', data); },
  getRisksByWork(workId) { return this.getRisks().filter(r => r.workId === workId); },
  addRisk(risk) {
    const risks = this.getRisks();
    risk.id = risk.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    risks.push(risk);
    this.saveRisks(risks);
    return risk;
  },
  updateRisk(id, updates) {
    const risks = this.getRisks();
    const idx = risks.findIndex(r => r.id === id);
    if (idx !== -1) { Object.assign(risks[idx], updates); this.saveRisks(risks); }
  },
  deleteRisk(id) {
    this.saveRisks(this.getRisks().filter(r => r.id !== id));
  },

  // --- TBM ---
  getTBMs() { return this._getAll('tbms'); },
  saveTBMs(data) { this._setAll('tbms', data); },
  addTBM(tbm) {
    const tbms = this.getTBMs();
    tbm.id = tbm.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    tbms.push(tbm);
    this.saveTBMs(tbms);
    return tbm;
  },
  getTBMByDate(date) { return this.getTBMs().find(t => t.시행일 === date); },

  // --- 안전관리비 자동 계산 ---
  calcSafetyCost(project) {
    const 대상금액 = (project.재료비_지입 || 0) + (project.직접노무비 || 0);
    const 총공사금액 = (project.재료비_지입 || 0) + (project.재료비_사급 || 0)
                     + (project.직접노무비 || 0) + (project.간접노무비 || 0);

    let 요율 = 0;
    if (총공사금액 < 500000000) 요율 = 0.0293;
    else if (총공사금액 < 5000000000) 요율 = 0.0186;
    else 요율 = 0.0197;

    return Math.round(대상금액 * 요율 * 1.2);
  },

  // --- 공사일수 계산 ---
  calcDays(start, end) {
    if (!start || !end) return 0;
    const s = new Date(start), e = new Date(end);
    return Math.ceil((e - s) / (1000 * 60 * 60 * 24));
  },

  // --- 데이터 백업/복원 ---
  exportAll() {
    return JSON.stringify({
      project: this.getProject(),
      persons: this.getPersons(),
      works: this.getWorks(),
      risks: this.getRisks(),
      tbms: this.getTBMs(),
      exportDate: new Date().toISOString()
    }, null, 2);
  },
  importAll(json) {
    try {
      const data = JSON.parse(json);
      if (data.project) this.saveProject(data.project);
      if (data.persons) this.savePersons(data.persons);
      if (data.works) this.saveWorks(data.works);
      if (data.risks) this.saveRisks(data.risks);
      if (data.tbms) this.saveTBMs(data.tbms);
      return true;
    } catch { return false; }
  },
  clearAll() {
    ['project','persons','works','risks','tbms'].forEach(k => localStorage.removeItem(k));
  }
};

// --- IndexedDB (SIF DB — 대용량) ---
const SIFDB = {
  db: null,
  DB_NAME: 'SafetySIFDB',
  DB_VERSION: 1,

  async init() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(this.DB_NAME, this.DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('sif')) {
          const store = db.createObjectStore('sif', { keyPath: 'id' });
          store.createIndex('기인물', '기인물', { unique: false });
          store.createIndex('작업명', '작업명', { unique: false });
          store.createIndex('공종', '공종', { unique: false });
          store.createIndex('재해형태', '재해형태', { unique: false });
        }
        if (!db.objectStoreNames.contains('helper')) {
          db.createObjectStore('helper', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('education')) {
          db.createObjectStore('education', { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = (e) => { this.db = e.target.result; resolve(); };
      req.onerror = (e) => reject(e.target.error);
    });
  },

  async loadJSON(storeName, url) {
    const tx = this.db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const count = await new Promise(r => { const req = store.count(); req.onsuccess = () => r(req.result); });
    if (count > 0) return; // already loaded

    const res = await fetch(url);
    const data = await res.json();
    const wtx = this.db.transaction(storeName, 'readwrite');
    const wstore = wtx.objectStore(storeName);
    data.forEach((item, i) => { if (!item.id) item.id = i + 1; wstore.put(item); });
    return new Promise((resolve, reject) => { wtx.oncomplete = resolve; wtx.onerror = reject; });
  },

  async search기인물(keyword) {
    const tx = this.db.transaction('sif', 'readonly');
    const store = tx.objectStore('sif');
    const results = [];
    return new Promise((resolve) => {
      store.openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          if (cursor.value.기인물 && cursor.value.기인물.includes(keyword)) {
            results.push(cursor.value);
          }
          cursor.continue();
        } else {
          resolve(results);
        }
      };
    });
  },

  async search작업명(keyword) {
    const tx = this.db.transaction('sif', 'readonly');
    const store = tx.objectStore('sif');
    const results = [];
    return new Promise((resolve) => {
      store.openCursor().onsuccess = (e) => {
        const cursor = e.target.result;
        if (cursor) {
          if (cursor.value.작업명 && cursor.value.작업명.includes(keyword)) {
            results.push(cursor.value);
          }
          cursor.continue();
        } else {
          resolve(results);
        }
      };
    });
  },

  async getAll(storeName) {
    const tx = this.db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    return new Promise((resolve) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
    });
  },

  async get기인물Summary() {
    const all = await this.getAll('sif');
    const summary = {};
    all.forEach(item => {
      const key = item.기인물;
      if (!key) return;
      if (!summary[key]) summary[key] = { 기인물: key, 건수: 0, 재해형태: {}, 작업명: {} };
      summary[key].건수++;
      if (item.재해형태) {
        summary[key].재해형태[item.재해형태] = (summary[key].재해형태[item.재해형태] || 0) + 1;
      }
      if (item.작업명) {
        summary[key].작업명[item.작업명] = (summary[key].작업명[item.작업명] || 0) + 1;
      }
    });
    return Object.values(summary).sort((a, b) => b.건수 - a.건수);
  }
};
