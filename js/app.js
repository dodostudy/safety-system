// ============================================================
// app.js — 메인 SPA 라우터 + 모든 모듈 통합
// ============================================================

// --- 모바일 사이드바 ---
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-overlay').classList.add('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

// --- PDF 다운로드 (html2pdf.js) ---
function downloadPDF(elementId, filename, orientation) {
  const el = document.getElementById(elementId);
  if (!el || !el.innerHTML.trim()) { alert('출력할 내용이 없습니다.'); return; }
  const project = Store.getProject();
  const pdfName = (project.공사명 ? project.공사명 + '_' : '') + filename + '.pdf';
  const opt = {
    margin: orientation === 'landscape' ? [8, 10, 8, 10] : [10, 8, 10, 8],
    filename: pdfName,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: orientation },
    pagebreak: { mode: ['css', 'legacy'], avoid: ['.no-break'] },
  };
  html2pdf().set(opt).from(el).save();
}

// --- 현재 모드 ---
let currentMode = 'plan'; // 'plan' | 'risk'

// --- 모드 전환 ---
function switchMode(mode) {
  currentMode = mode;
  // 탭 버튼 스타일
  document.getElementById('mode-btn-plan').className =
    'flex-1 py-3 text-sm font-semibold text-center transition-colors ' +
    (mode === 'plan' ? 'mode-tab-active' : 'text-gray-400 hover:text-gray-600');
  document.getElementById('mode-btn-risk').className =
    'flex-1 py-3 text-sm font-semibold text-center transition-colors ' +
    (mode === 'risk' ? 'mode-tab-active' : 'text-gray-400 hover:text-gray-600');

  // 사이드바 항목 표시/숨김
  document.querySelectorAll('.sidebar-item[data-mode]').forEach(el => {
    const itemMode = el.getAttribute('data-mode');
    if (itemMode === 'all' || itemMode === mode) {
      el.classList.remove('mode-hidden');
    } else {
      el.classList.add('mode-hidden');
    }
  });

  // 모드 전환 시 첫 페이지로 이동
  if (mode === 'plan') {
    navigate('step1');
  } else {
    navigate('step1');
  }
}

// --- SPA 라우팅 ---
const PAGE_TITLES = {
  'step1': 'STEP 1. 기본정보',
  'step2': 'STEP 2. 조직/인원',
  'step3': 'STEP 3. 공정등록',
  'step4': 'STEP 4. 위험성평가',
  'print-risk': '위험성평가표',
  'print-tbm': 'TBM 일지',
  'print-plan': '안전관리계획서',
  'sif-search': 'SIF DB 검색',
  'settings': '설정',
};

function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.sidebar-item').forEach(el => el.classList.remove('active'));
  const nav = document.querySelector(`[data-nav="${page}"]`);
  if (nav) nav.classList.add('active');

  // 모바일: 사이드바 닫기 + 페이지 제목 표시
  closeSidebar();
  const mTitle = document.getElementById('mobile-page-title');
  if (mTitle) mTitle.textContent = PAGE_TITLES[page] || '';

  if (page === 'step1') loadStep1();
  if (page === 'step2') loadStep2();
  if (page === 'step3') loadStep3();
  if (page === 'step4') loadStep4();
  if (page === 'print-risk') renderRiskPrint();
  if (page === 'print-tbm') loadTBMPage();
  if (page === 'print-plan') renderPlanPrint();
}

// ============================================================
// STEP 1: 프로젝트 기본정보
// ============================================================
function loadStep1() {
  const p = Store.getProject();
  document.getElementById('pj-name').value = p.공사명 || '';
  document.getElementById('pj-owner').value = p.발주처 || '';
  document.getElementById('pj-owner-dept').value = p.발주처부서 || '';
  document.getElementById('pj-contractor').value = p.도급업체 || '';
  document.getElementById('pj-start').value = p.공사기간_시작 || '';
  document.getElementById('pj-end').value = p.공사기간_종료 || '';
  document.getElementById('pj-days').value = p.공사일수 || '';
  document.getElementById('pj-amount').value = p.도급금액 || '';
  document.getElementById('pj-mat1').value = p.재료비_지입 || '';
  document.getElementById('pj-mat2').value = p.재료비_사급 || '';
  document.getElementById('pj-labor1').value = p.직접노무비 || '';
  document.getElementById('pj-labor2').value = p.간접노무비 || '';
  document.getElementById('pj-purpose').value = p.공사목적 || '';
  document.getElementById('pj-location').value = p.작업장소 || '';
  document.getElementById('pj-facility').value = p.관련설비 || '';
  document.getElementById('pj-safety-goal').value = p.안전보건목표 || '';
  updateSafetyCost();
}

function saveStep1() {
  const p = {
    공사명: document.getElementById('pj-name').value,
    발주처: document.getElementById('pj-owner').value,
    발주처부서: document.getElementById('pj-owner-dept').value,
    도급업체: document.getElementById('pj-contractor').value,
    공사기간_시작: document.getElementById('pj-start').value,
    공사기간_종료: document.getElementById('pj-end').value,
    공사일수: parseInt(document.getElementById('pj-days').value) || 0,
    도급금액: parseInt(document.getElementById('pj-amount').value) || 0,
    재료비_지입: parseInt(document.getElementById('pj-mat1').value) || 0,
    재료비_사급: parseInt(document.getElementById('pj-mat2').value) || 0,
    직접노무비: parseInt(document.getElementById('pj-labor1').value) || 0,
    간접노무비: parseInt(document.getElementById('pj-labor2').value) || 0,
    안전관리비: Store.calcSafetyCost({
      재료비_지입: parseInt(document.getElementById('pj-mat1').value) || 0,
      재료비_사급: parseInt(document.getElementById('pj-mat2').value) || 0,
      직접노무비: parseInt(document.getElementById('pj-labor1').value) || 0,
      간접노무비: parseInt(document.getElementById('pj-labor2').value) || 0,
    }),
    공사목적: document.getElementById('pj-purpose').value,
    작업장소: document.getElementById('pj-location').value,
    관련설비: document.getElementById('pj-facility').value,
    안전보건목표: document.getElementById('pj-safety-goal').value,
  };
  Store.saveProject(p);
}

function updateSafetyCost() {
  const cost = Store.calcSafetyCost({
    재료비_지입: parseInt(document.getElementById('pj-mat1').value) || 0,
    재료비_사급: parseInt(document.getElementById('pj-mat2').value) || 0,
    직접노무비: parseInt(document.getElementById('pj-labor1').value) || 0,
    간접노무비: parseInt(document.getElementById('pj-labor2').value) || 0,
  });
  document.getElementById('pj-safety-cost').textContent = formatNumber(cost) + ' 원';
  const s = document.getElementById('pj-start').value;
  const e = document.getElementById('pj-end').value;
  if (s && e) document.getElementById('pj-days').value = Store.calcDays(s, e);
}

document.addEventListener('DOMContentLoaded', () => {
  ['pj-mat1','pj-mat2','pj-labor1','pj-labor2','pj-start','pj-end'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', updateSafetyCost);
  });
});

// ============================================================
// STEP 2: 조직 / 인원
// ============================================================
const ROLES = ['현장대리인','안전관리자','관리감독자','공사감독원','작업자'];

function loadStep2() {
  const persons = Store.getPersons();
  const tbody = document.getElementById('person-table-body');
  tbody.innerHTML = '';
  if (persons.length === 0) {
    ROLES.forEach(role => addPersonRow(role));
  } else {
    persons.forEach(p => addPersonRow(p.역할, p));
  }
}

function addPersonRow(role = '작업자', data = null) {
  const tbody = document.getElementById('person-table-body');
  const tr = document.createElement('tr');
  tr.className = 'border-b hover:bg-gray-50';
  tr.dataset.id = data?.id || '';
  tr.innerHTML = `
    <td class="px-1 py-1">
      <select class="table-input person-role border rounded px-2 py-1">
        ${ROLES.map(r => `<option value="${r}" ${r===role?'selected':''}>${r}</option>`).join('')}
      </select>
    </td>
    <td class="px-1 py-1"><input class="table-input person-name border rounded px-2 py-1" value="${data?.성명||''}" placeholder="성명"></td>
    <td class="px-1 py-1"><input class="table-input person-title border rounded px-2 py-1" value="${data?.직책||''}" placeholder="직책"></td>
    <td class="px-1 py-1"><input class="table-input person-phone border rounded px-2 py-1" value="${data?.연락처||''}" placeholder="010-0000-0000"></td>
    <td class="px-1 py-1"><input class="table-input person-org border rounded px-2 py-1" value="${data?.소속||''}" placeholder="소속"></td>
    <td class="px-1 py-1 text-center">
      <button onclick="this.closest('tr').remove()" class="text-red-400 hover:text-red-600 text-lg">&times;</button>
    </td>
  `;
  tbody.appendChild(tr);
}

function saveStep2() {
  const rows = document.querySelectorAll('#person-table-body tr');
  const persons = [];
  rows.forEach(tr => {
    const name = tr.querySelector('.person-name').value.trim();
    if (!name) return;
    persons.push({
      id: tr.dataset.id || uid(),
      역할: tr.querySelector('.person-role').value,
      성명: name,
      직책: tr.querySelector('.person-title').value.trim(),
      연락처: tr.querySelector('.person-phone').value.trim(),
      소속: tr.querySelector('.person-org').value.trim(),
    });
  });
  Store.savePersons(persons);
}

// ============================================================
// STEP 3: 공정(작업) 등록
// ============================================================
const PERMITS = ['화기작업','일반작업','밀폐공간작업','고소작업','전기작업','굴착작업','잠수작업','중장비작업','방사선작업'];

function loadStep3() {
  const works = Store.getWorks();
  const tbody = document.getElementById('work-table-body');
  tbody.innerHTML = '';
  if (works.length === 0) {
    addWorkRow();
  } else {
    works.forEach(w => addWorkRow(w));
  }
}

function addWorkRow(data = null) {
  const tbody = document.getElementById('work-table-body');
  const idx = tbody.children.length + 1;
  const tr = document.createElement('tr');
  tr.className = 'border-b hover:bg-gray-50';
  tr.dataset.id = data?.id || '';
  const permits = data?.안전허가 || [];
  tr.innerHTML = `
    <td class="px-1 py-1"><input class="table-input work-no border rounded px-2 py-1 w-16" value="${data?.공정번호||idx+'.0'}" placeholder="${idx}.0"></td>
    <td class="px-1 py-1"><input class="table-input work-name border rounded px-2 py-1" value="${data?.작업명||''}" placeholder="작업명"></td>
    <td class="px-1 py-1"><input class="table-input work-desc border rounded px-2 py-1" value="${data?.작업내용||''}" placeholder="작업내용"></td>
    <td class="px-1 py-1"><input class="table-input work-loc border rounded px-2 py-1" value="${data?.작업장소||''}" placeholder="장소"></td>
    <td class="px-1 py-1"><input class="table-input work-start border rounded px-2 py-1" type="date" value="${data?.작업기간_시작||''}"></td>
    <td class="px-1 py-1"><input class="table-input work-end border rounded px-2 py-1" type="date" value="${data?.작업기간_종료||''}"></td>
    <td class="px-1 py-1"><input class="table-input work-crew border rounded px-2 py-1 w-12" type="number" value="${data?.투입인원||''}" placeholder="0"></td>
    <td class="px-1 py-1"><input class="table-input work-equip border rounded px-2 py-1" value="${data?.투입장비||''}" placeholder="장비명"></td>
    <td class="px-1 py-1"><input class="table-input work-ppe border rounded px-2 py-1" value="${data?.보호구||''}" placeholder="보호구"></td>
    <td class="px-1 py-1">
      <div class="flex flex-wrap gap-1">
        ${PERMITS.map(p => `<label class="text-xs whitespace-nowrap"><input type="checkbox" class="work-permit" value="${p}" ${permits.includes(p)?'checked':''}> ${p.replace('작업','')}</label>`).join('')}
      </div>
    </td>
    <td class="px-1 py-1 text-center">
      <button onclick="this.closest('tr').remove()" class="text-red-400 hover:text-red-600 text-lg">&times;</button>
    </td>
  `;
  tbody.appendChild(tr);
}

function saveStep3() {
  const rows = document.querySelectorAll('#work-table-body tr');
  const works = [];
  rows.forEach(tr => {
    const name = tr.querySelector('.work-name').value.trim();
    if (!name) return;
    const permits = [];
    tr.querySelectorAll('.work-permit:checked').forEach(cb => permits.push(cb.value));
    works.push({
      id: tr.dataset.id || uid(),
      공정번호: tr.querySelector('.work-no').value.trim(),
      작업명: name,
      작업내용: tr.querySelector('.work-desc').value.trim(),
      작업장소: tr.querySelector('.work-loc').value.trim(),
      작업기간_시작: tr.querySelector('.work-start').value,
      작업기간_종료: tr.querySelector('.work-end').value,
      투입인원: parseInt(tr.querySelector('.work-crew').value) || 0,
      투입장비: tr.querySelector('.work-equip').value.trim(),
      보호구: tr.querySelector('.work-ppe').value.trim(),
      안전허가: permits,
    });
  });
  Store.saveWorks(works);
}

// ============================================================
// STEP 4: 위험성평가
// ============================================================
function loadStep4() {
  const works = Store.getWorks();
  const sel = document.getElementById('risk-work-select');
  sel.innerHTML = '<option value="">-- 공정을 선택하세요 --</option>';
  works.forEach(w => {
    sel.innerHTML += `<option value="${w.id}">${w.공정번호} ${w.작업명}</option>`;
  });
}

function loadRiskForWork() {
  const workId = document.getElementById('risk-work-select').value;
  const tbody = document.getElementById('risk-table-body');
  tbody.innerHTML = '';
  if (!workId) return;

  const risks = Store.getRisksByWork(workId);
  const work = Store.getWorks().find(w => w.id === workId);
  if (risks.length === 0) {
    addRiskRow(work);
  } else {
    risks.forEach(r => addRiskRow(work, r));
  }
}

function addRiskRow(work = null, data = null) {
  const workId = work?.id || document.getElementById('risk-work-select').value;
  if (!workId) { alert('공정을 먼저 선택하세요'); return; }
  const w = work || Store.getWorks().find(w => w.id === workId);
  const tbody = document.getElementById('risk-table-body');
  const idx = tbody.children.length + 1;
  const tr = document.createElement('tr');
  tr.className = 'border-b hover:bg-gray-50';
  tr.dataset.id = data?.id || '';
  tr.dataset.workId = workId;

  const p1 = data?.가능성_전 || 2, s1 = data?.중대성_전 || 3;
  const p2 = data?.가능성_후 || 1, s2 = data?.중대성_후 || 1;
  const score1 = p1 * s1, score2 = p2 * s2;
  const rc1 = riskColor(score1), rc2 = riskColor(score2);

  tr.innerHTML = `
    <td class="px-1 py-1 text-center"><input class="table-input risk-no border rounded px-1 py-1 w-16 text-center" value="${data?.공정번호||w.공정번호+'-'+idx}"></td>
    <td class="px-1 py-1"><input class="table-input risk-step border rounded px-2 py-1" value="${data?.작업단계||''}" placeholder="작업단계"></td>
    <td class="px-1 py-1"><input class="table-input risk-hazard border rounded px-2 py-1" value="${data?.유해위험요인||''}" placeholder="유해/위험요인"></td>
    <td class="px-1 py-1"><input class="table-input risk-measure border rounded px-2 py-1" value="${data?.안전조치사항||''}" placeholder="안전조치사항"></td>
    <td class="px-1 py-1"><input class="table-input risk-p1 border rounded px-1 py-1 w-12 text-center" type="number" min="1" max="5" value="${p1}" onchange="calcRiskScore(this)"></td>
    <td class="px-1 py-1"><input class="table-input risk-s1 border rounded px-1 py-1 w-12 text-center" type="number" min="1" max="5" value="${s1}" onchange="calcRiskScore(this)"></td>
    <td class="px-1 py-1 text-center"><span class="risk-score1 risk-badge" style="background:${rc1.bg};color:${rc1.text}">${score1}</span></td>
    <td class="px-1 py-1"><input class="table-input risk-p2 border rounded px-1 py-1 w-12 text-center" type="number" min="1" max="5" value="${p2}" onchange="calcRiskScore(this)"></td>
    <td class="px-1 py-1"><input class="table-input risk-s2 border rounded px-1 py-1 w-12 text-center" type="number" min="1" max="5" value="${s2}" onchange="calcRiskScore(this)"></td>
    <td class="px-1 py-1 text-center"><span class="risk-score2 risk-badge" style="background:${rc2.bg};color:${rc2.text}">${score2}</span></td>
    <td class="px-1 py-1 text-center"><button onclick="this.closest('tr').remove()" class="text-red-400 hover:text-red-600">&times;</button></td>
  `;
  tbody.appendChild(tr);
}

function calcRiskScore(input) {
  const tr = input.closest('tr');
  const p1 = parseInt(tr.querySelector('.risk-p1').value) || 1;
  const s1 = parseInt(tr.querySelector('.risk-s1').value) || 1;
  const p2 = parseInt(tr.querySelector('.risk-p2').value) || 1;
  const s2 = parseInt(tr.querySelector('.risk-s2').value) || 1;
  const score1 = p1 * s1, score2 = p2 * s2;
  const rc1 = riskColor(score1), rc2 = riskColor(score2);
  const el1 = tr.querySelector('.risk-score1');
  const el2 = tr.querySelector('.risk-score2');
  el1.textContent = score1; el1.style.background = rc1.bg; el1.style.color = rc1.text;
  el2.textContent = score2; el2.style.background = rc2.bg; el2.style.color = rc2.text;
}

function saveStep4() {
  const rows = document.querySelectorAll('#risk-table-body tr');
  const workId = document.getElementById('risk-work-select').value;
  if (!workId) return;
  let allRisks = Store.getRisks().filter(r => r.workId !== workId);
  rows.forEach(tr => {
    const hazard = tr.querySelector('.risk-hazard').value.trim();
    if (!hazard) return;
    const p1 = parseInt(tr.querySelector('.risk-p1').value) || 1;
    const s1 = parseInt(tr.querySelector('.risk-s1').value) || 1;
    const p2 = parseInt(tr.querySelector('.risk-p2').value) || 1;
    const s2 = parseInt(tr.querySelector('.risk-s2').value) || 1;
    allRisks.push({
      id: tr.dataset.id || uid(),
      workId: workId,
      공정번호: tr.querySelector('.risk-no').value.trim(),
      작업단계: tr.querySelector('.risk-step').value.trim(),
      유해위험요인: hazard,
      안전조치사항: tr.querySelector('.risk-measure').value.trim(),
      가능성_전: p1, 중대성_전: s1, 위험도_전: p1*s1,
      가능성_후: p2, 중대성_후: s2, 위험도_후: p2*s2,
    });
  });
  Store.saveRisks(allRisks);
  alert('저장되었습니다.');
}

// ============================================================
// SIF DB 검색 / 모달
// ============================================================
async function searchSIF() {
  const keyword = document.getElementById('sif-keyword').value.trim();
  if (!keyword) return;
  const results = await SIFDB.search기인물(keyword);
  const container = document.getElementById('sif-results');
  if (results.length === 0) {
    container.innerHTML = '<p class="text-gray-400">검색 결과가 없습니다.</p>';
    return;
  }
  container.innerHTML = results.slice(0, 50).map(r => `
    <div class="p-3 border rounded-lg bg-white">
      <div class="flex gap-2 mb-1">
        <span class="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded">${r.기인물||''}</span>
        <span class="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">${r.재해형태||''}</span>
        <span class="text-xs bg-gray-100 px-2 py-0.5 rounded">${r.작업명||''}</span>
      </div>
      <p class="text-sm text-gray-700">${(r.재해개요||'').substring(0,150)}...</p>
      <p class="text-xs text-green-700 mt-1">${r.감소대책||''}</p>
    </div>
  `).join('');
}

function showSIFModal() { document.getElementById('sif-modal').classList.remove('hidden'); }
function closeSIFModal() { document.getElementById('sif-modal').classList.add('hidden'); }

let sifModalResults = [];
async function searchSIFModal() {
  const keyword = document.getElementById('sif-modal-keyword').value.trim();
  if (!keyword) return;
  sifModalResults = await SIFDB.search기인물(keyword);
  const container = document.getElementById('sif-modal-results');
  if (sifModalResults.length === 0) {
    container.innerHTML = '<p class="text-gray-400">결과 없음</p>';
    return;
  }
  const groups = {};
  sifModalResults.forEach(r => {
    const key = r.재해형태 || '기타';
    if (!groups[key]) groups[key] = { 재해형태: key, 건수: 0, 사례: [], 대책: new Set() };
    groups[key].건수++;
    if (groups[key].사례.length < 2) groups[key].사례.push(r.재해개요);
    if (r.감소대책) r.감소대책.split('\n').forEach(d => groups[key].대책.add(d.trim()));
  });
  container.innerHTML = Object.values(groups).map(g => `
    <div class="p-3 border rounded-lg">
      <label class="flex items-start gap-2 cursor-pointer">
        <input type="checkbox" class="sif-check mt-1" data-type="${g.재해형태}" data-count="${g.건수}">
        <div>
          <div class="font-semibold">${g.재해형태} (${g.건수}건)</div>
          <p class="text-xs text-gray-500 mt-1">${g.사례[0]?.substring(0,100)||''}...</p>
          <p class="text-xs text-green-700 mt-1">${[...g.대책].slice(0,3).join(' / ')}</p>
        </div>
      </label>
    </div>
  `).join('');
}

function applySIFToRisk() {
  const checked = document.querySelectorAll('.sif-check:checked');
  if (checked.length === 0) { alert('항목을 선택하세요'); return; }
  const workId = document.getElementById('risk-work-select').value;
  if (!workId) { alert('공정을 먼저 선택하세요'); closeSIFModal(); return; }
  const work = Store.getWorks().find(w => w.id === workId);
  checked.forEach(cb => {
    const type = cb.dataset.type;
    const items = sifModalResults.filter(r => r.재해형태 === type);
    const 대책 = items.find(i => i.감소대책)?.감소대책?.split('\n')[0] || '';
    addRiskRow(work, {
      작업단계: '',
      유해위험요인: type,
      안전조치사항: 대책.replace(/^▶\s*/, ''),
      가능성_전: 3, 중대성_전: 4, 가능성_후: 1, 중대성_후: 2,
    });
  });
  closeSIFModal();
}

// ============================================================
// 공통 인쇄 스타일
// ============================================================
const PS = {
  font: "font-family:'Malgun Gothic','맑은 고딕',sans-serif;",
  td: "border:1px solid #000; padding:4px 6px; font-size:9pt; vertical-align:middle;",
  th: "border:1px solid #000; padding:4px 6px; font-size:9pt; font-weight:bold; text-align:center; background:#f0f0f0; vertical-align:middle;",
  title: "font-size:18pt; font-weight:bold;",
  section: "font-size:11pt; font-weight:bold; background:#f7f7f7; border:1px solid #000; padding:4px 6px;",
  table: "width:100%; border-collapse:collapse; border:2px solid #000;",
  cb(checked) { return checked ? '■' : '□'; },
};

// ============================================================
// TBM 일지 출력 (2페이지 — 양식 정합)
// ============================================================
function loadTBMPage() {
  const works = Store.getWorks();
  const persons = Store.getPersons();
  const sel = document.getElementById('tbm-work-select');
  sel.innerHTML = '<option value="">-- 선택 --</option>';
  works.forEach(w => { sel.innerHTML += `<option value="${w.id}">${w.공정번호} ${w.작업명}</option>`; });
  const leader = document.getElementById('tbm-leader');
  leader.innerHTML = '';
  persons.filter(p => ['현장대리인','관리감독자','안전관리자'].includes(p.역할)).forEach(p => {
    leader.innerHTML += `<option value="${p.id}">${p.성명} (${p.역할})</option>`;
  });
  document.getElementById('tbm-date').value = new Date().toISOString().split('T')[0];
}

function loadTBMRisks() {
  const workId = document.getElementById('tbm-work-select').value;
  const container = document.getElementById('tbm-risk-selector');
  const list = document.getElementById('tbm-risk-list');
  if (!workId) { container.classList.add('hidden'); return; }
  const risks = Store.getRisksByWork(workId);
  if (risks.length === 0) { container.classList.add('hidden'); return; }
  container.classList.remove('hidden');
  list.innerHTML = `
    <table class="w-full text-sm">
      <thead class="bg-gray-50">
        <tr><th class="px-3 py-2 w-12">선택</th><th class="px-3 py-2 text-left">유해/위험요인</th><th class="px-3 py-2 text-left">안전조치사항</th><th class="px-3 py-2 w-16">위험도</th></tr>
      </thead>
      <tbody>
        ${risks.sort((a,b) => b.위험도_전 - a.위험도_전).map(r => {
          const rc = riskColor(r.위험도_전);
          return `<tr class="border-b">
            <td class="px-3 py-2 text-center"><input type="checkbox" class="tbm-risk-check" data-risk-id="${r.id}"></td>
            <td class="px-3 py-2">${r.유해위험요인}</td>
            <td class="px-3 py-2">${r.안전조치사항}</td>
            <td class="px-3 py-2 text-center"><span class="risk-badge" style="background:${rc.bg};color:${rc.text}">${r.위험도_전}</span></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>`;
  tbmSelectTop3();
}

function tbmSelectTop3() { document.querySelectorAll('.tbm-risk-check').forEach((cb, i) => cb.checked = i < 3); }
function tbmSelectAll() { document.querySelectorAll('.tbm-risk-check').forEach(cb => cb.checked = true); }
function tbmDeselectAll() { document.querySelectorAll('.tbm-risk-check').forEach(cb => cb.checked = false); }

function renderTBMPreview() {
  const project = Store.getProject();
  const workId = document.getElementById('tbm-work-select').value;
  const work = Store.getWorks().find(w => w.id === workId);
  const date = document.getElementById('tbm-date').value;
  const leaderId = document.getElementById('tbm-leader').value;
  const leader = Store.getPersons().find(p => p.id === leaderId);
  const workers = Store.getPersons().filter(p => p.역할 === '작업자');
  if (!work) { alert('공정을 선택하세요'); return; }

  const checkedIds = [];
  document.querySelectorAll('.tbm-risk-check:checked').forEach(cb => checkedIds.push(cb.dataset.riskId));
  const selectedRisks = Store.getRisks().filter(r => checkedIds.includes(r.id));
  const topRisk = [...selectedRisks].sort((a,b) => b.위험도_전 - a.위험도_전)[0];
  const allPermits = PERMITS.map(p => `${PS.cb((work.안전허가||[]).includes(p))} ${p}`).join('  ');
  const dateKR = formatDateKR(date);
  const maxAttendees = Math.max(workers.length, 8);

  // ===== 참석자 행 생성 =====
  let attendeeRows = '';
  for (let i = 0; i < maxAttendees; i++) {
    const w = workers[i];
    attendeeRows += `<tr style="font-size:8pt; height:22px;">
      <td style="${PS.td}">${w?.소속||''}</td>
      <td style="${PS.td}">${w?.성명||''}</td>
      <td style="${PS.td}"></td>
      <td style="${PS.td} text-align:center;">□</td>
      <td style="${PS.td} text-align:center;">□</td>
      <td style="${PS.td}"></td>
      <td style="${PS.td}"></td>
      <td style="${PS.td} text-align:center;">□</td>
      <td style="${PS.td}"></td>
      <td style="${PS.td} text-align:center;">□</td>
      <td style="${PS.td}"></td>
      <td style="${PS.td} text-align:center;">□</td>
    </tr>`;
  }

  // ===== 위험예지 행 (최대 3건 + 빈행) =====
  let riskRows = '';
  for (let i = 0; i < 3; i++) {
    const r = selectedRisks[i];
    riskRows += `<tr style="font-size:9pt;">
      <td style="${PS.td} text-align:center; width:30px; height:36px;">${i+1}</td>
      <td style="${PS.td}">${r?.유해위험요인||''}</td>
      <td style="${PS.td}">${r?.안전조치사항||''}</td>
      <td style="${PS.td} text-align:center; width:30px;">□</td>
    </tr>`;
  }

  const container = document.getElementById('print-tbm-content');
  container.innerHTML = `
  <div style="${PS.font} font-size:10pt; color:#000; line-height:1.5;">
    <!-- ========== 페이지 1 ========== -->
    <div>
      <!-- 제목 + 결재란 -->
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
        <h1 style="${PS.title}">TBM 일지</h1>
        <table style="border-collapse:collapse;">
          <tr>
            <td style="${PS.td} width:12mm; background:#f0f0f0; font-size:8pt; text-align:center;" rowspan="2">결<br>재</td>
            <td style="${PS.th} width:22mm; font-size:8pt;">담 당</td>
            <td style="${PS.th} width:22mm; font-size:8pt;">관리감독자</td>
            <td style="${PS.th} width:22mm; font-size:8pt;">소 장</td>
          </tr>
          <tr>
            <td style="${PS.td} height:20mm;"></td>
            <td style="${PS.td} height:20mm;"></td>
            <td style="${PS.td} height:20mm;"></td>
          </tr>
        </table>
      </div>

      <!-- 기본정보 -->
      <table style="width:100%; font-size:9pt; margin-bottom:6px;">
        <tr>
          <td style="padding:2px 0;">○ 회사명 : ${project.도급업체}</td>
          <td style="padding:2px 0;">○ 시행부서명 : </td>
        </tr>
        <tr>
          <td style="padding:2px 0;">○ 시행일 : ${dateKR}</td>
          <td style="padding:2px 0;">작업책임자(조장) : ${leader?.성명||''}　　　(서명)</td>
        </tr>
      </table>

      <!-- 작업정보 -->
      <table style="${PS.table} margin-bottom:6px;">
        <tr><td colspan="4" style="${PS.section}">▣ 작 업 명 : ${work.작업명}</td></tr>
        <tr><td colspan="4" style="${PS.section}">▣ 작 업 내 용</td></tr>
        <tr>
          <td style="${PS.td} width:50%;">○ 작업장소 : ${work.작업장소}</td>
          <td style="${PS.td}">○ 작업시간 : </td>
        </tr>
        <tr>
          <td style="${PS.td}">○ 투입장비 : ${work.투입장비||''}</td>
          <td style="${PS.td}">○ 투입인원 : ${work.투입인원||''} 명</td>
        </tr>
        <tr>
          <td colspan="2" style="${PS.td} font-size:8pt;">○ 안전허가 : ${allPermits}</td>
        </tr>
      </table>

      <!-- 위험예지활동 -->
      <table style="${PS.table} margin-bottom:6px;">
        <tr><td colspan="4" style="${PS.section}">▣ 위험예지활동 (위험성평가 활용)</td></tr>
        <tr style="background:#f0f0f0;">
          <th style="${PS.th} width:30px;">순번</th>
          <th style="${PS.th}">유해·위험요인</th>
          <th style="${PS.th}">안전대책</th>
          <th style="${PS.th} width:30px;">확인</th>
        </tr>
        ${riskRows}
        <tr>
          <td colspan="4" style="${PS.td} font-weight:bold; height:28px;">
            One Point : ${topRisk ? topRisk.유해위험요인 + ' → ' + topRisk.안전조치사항 : ''}
          </td>
        </tr>
      </table>

      <!-- 점검사항 체크리스트 -->
      <table style="${PS.table} margin-bottom:6px;">
        <tr><td colspan="8" style="${PS.section}">▣ 점검사항 및 확인(Check List)</td></tr>
        <tr style="font-size:8pt;">
          <td colspan="4" style="${PS.td} font-weight:bold; background:#f9f9f9;">적용 절차서</td>
          <td colspan="4" style="${PS.td} font-weight:bold; background:#f9f9f9;">적용 작업 전 안전점검표</td>
        </tr>
        <tr style="font-size:7pt; background:#f0f0f0;">
          <th style="${PS.th} width:22px;">NO</th>
          <th style="${PS.th}">점검 및 확인</th>
          <th style="${PS.th} width:20px;">예</th>
          <th style="${PS.th} width:28px;">아니오</th>
          <th style="${PS.th} width:22px;">NO</th>
          <th style="${PS.th}">점검 및 확인</th>
          <th style="${PS.th} width:20px;">예</th>
          <th style="${PS.th} width:28px;">아니오</th>
        </tr>
        <tr style="font-size:8pt;">
          <td style="${PS.td} text-align:center;">1</td>
          <td style="${PS.td}">작업에 필요한 <b>안전작업허가서</b>는 발행되었는가?</td>
          <td style="${PS.td} text-align:center;">□</td><td style="${PS.td} text-align:center;">□</td>
          <td style="${PS.td} text-align:center;">5</td>
          <td style="${PS.td}"><b>도면 및 정비절차서</b>는 검토하였는가?</td>
          <td style="${PS.td} text-align:center;">□</td><td style="${PS.td} text-align:center;">□</td>
        </tr>
        <tr style="font-size:8pt;">
          <td style="${PS.td} text-align:center;">2</td>
          <td style="${PS.td}"><b>작업조건과 작업범위</b>는 검토되었는가?</td>
          <td style="${PS.td} text-align:center;">□</td><td style="${PS.td} text-align:center;">□</td>
          <td style="${PS.td} text-align:center;">6</td>
          <td style="${PS.td}">사용장비에 대한 <b>안전확인점검 실시여부</b>를 확인 하였는가?</td>
          <td style="${PS.td} text-align:center;">□</td><td style="${PS.td} text-align:center;">□</td>
        </tr>
        <tr style="font-size:8pt;">
          <td style="${PS.td} text-align:center;">3</td>
          <td style="${PS.td}"><b>유해·위험요인</b>에 대하여 교육 및 안전조치는 하였는가?</td>
          <td style="${PS.td} text-align:center;">□</td><td style="${PS.td} text-align:center;">□</td>
          <td style="${PS.td} text-align:center;">7</td>
          <td style="${PS.td}">작업대상 설비는 <b>계통과 격리</b>되어 위험은 없는가?</td>
          <td style="${PS.td} text-align:center;">□</td><td style="${PS.td} text-align:center;">□</td>
        </tr>
        <tr style="font-size:8pt;">
          <td style="${PS.td} text-align:center;">4</td>
          <td style="${PS.td}">작업에 필요한 <b>안전한 작업방법</b>은 알고 있는가?(장비, 공구사용법 등)</td>
          <td style="${PS.td} text-align:center;">□</td><td style="${PS.td} text-align:center;">□</td>
          <td style="${PS.td} text-align:center;">8</td>
          <td style="${PS.td}">안전사고 발생시 <b>비상조치계획</b>을 알고 있는가?</td>
          <td style="${PS.td} text-align:center;">□</td><td style="${PS.td} text-align:center;">□</td>
        </tr>
      </table>

      <!-- 참석자 및 건강상태 확인 -->
      <table style="${PS.table}">
        <tr><td colspan="12" style="${PS.section}">▣ 참석자 및 건강상태 확인</td></tr>
        <tr style="font-size:7pt; background:#f0f0f0;">
          <th style="${PS.th}" rowspan="2">소속</th>
          <th style="${PS.th}" rowspan="2">성명</th>
          <th style="${PS.th}" rowspan="2">서명</th>
          <th style="${PS.th}" colspan="3">안전장구/개인보호구 착용</th>
          <th style="${PS.th}" colspan="4">개인별 건강상태 확인</th>
          <th style="${PS.th}" colspan="2">조(팀)원 내<br>건강이상자 발생여부</th>
        </tr>
        <tr style="font-size:6pt; background:#f0f0f0;">
          <th style="${PS.th}">안전모(화)</th>
          <th style="${PS.th}">안전대</th>
          <th style="${PS.th}">기타</th>
          <th style="${PS.th}">건강상태</th>
          <th style="${PS.th}">확인</th>
          <th style="${PS.th}">건강상태</th>
          <th style="${PS.th}">확인</th>
          <th style="${PS.th}">발생여부</th>
          <th style="${PS.th}">확인</th>
        </tr>
        <tr style="font-size:6pt; background:#f9f9f9;">
          <td style="${PS.td}" colspan="3"></td>
          <td style="${PS.td}" colspan="3"></td>
          <td style="${PS.th}" colspan="2">작업 전</td>
          <td style="${PS.th}" colspan="2">작업 후</td>
          <td style="${PS.td}" colspan="2"></td>
        </tr>
        ${attendeeRows}
      </table>
    </div>

    <!-- ========== 페이지 2 ========== -->
    <div style="page-break-before:always; margin-top:20px;">
      <!-- 작업 종료 후 피드백 미팅 -->
      <table style="${PS.table} margin-bottom:10px;">
        <tr><td style="${PS.section}">▣ 작업 종료 후 피드백 미팅</td></tr>
        <tr><td style="${PS.td} height:200px; vertical-align:top; padding:10px;">
          <p>○ </p>
          <p>○ </p>
          <p>○ </p>
          <p>○ </p>
        </td></tr>
      </table>

      <!-- 기타 -->
      <table style="${PS.table} margin-bottom:10px;">
        <tr>
          <td style="${PS.td} width:50px; font-weight:bold; text-align:center; vertical-align:top;" rowspan="2">기타</td>
          <td style="${PS.td} height:60px; vertical-align:top;">
            <b><u>TBM을 주관하는 조장이 당일 작업 중, 특이사항 및 이상사항 발생여부, 근무조 건강 이상상태 등 기재</u></b>
          </td>
        </tr>
        <tr>
          <td style="${PS.td}">감시자에게 필요한 안전장구를 지급하였습니까?　　　예□,　아니오□</td>
        </tr>
      </table>

      <!-- 도급인 전달사항 -->
      <table style="${PS.table}">
        <tr>
          <td style="${PS.td} width:50px; font-weight:bold; text-align:center; vertical-align:middle;" rowspan="2">도급인<br>전달<br>사항</td>
          <td style="${PS.td} height:150px; vertical-align:top;"></td>
        </tr>
        <tr>
          <td style="${PS.td} padding:0;">
            <table style="width:100%; border-collapse:collapse;">
              <tr>
                <td style="${PS.th} width:33%;">전달일시</td>
                <td style="${PS.th} width:33%;">전달자</td>
                <td style="${PS.th} width:33%;">서명</td>
              </tr>
              <tr>
                <td style="${PS.td} height:25px;"></td>
                <td style="${PS.td}"></td>
                <td style="${PS.td}"></td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  </div>`;
}

// ============================================================
// 위험성평가표 출력 (Table 1 작업개요 + Table 2 위험성평가표 + Table 4 결과확인)
// ============================================================
function renderRiskPrint() {
  const project = Store.getProject();
  const works = Store.getWorks();
  const allRisks = Store.getRisks();
  const persons = Store.getPersons();
  const container = document.getElementById('print-risk-content');
  const 현장대리인 = persons.find(p => p.역할 === '현장대리인') || {};
  const 안전관리자 = persons.find(p => p.역할 === '안전관리자') || {};

  let pages = '';

  // ===== 각 공정별 Table 1 + Table 2 출력 =====
  works.forEach(w => {
    const risks = allRisks.filter(r => r.workId === w.id);
    if (risks.length === 0) return;
    const permitStr = PERMITS.map(p => `${PS.cb((w.안전허가||[]).includes(p))} ${p}`).join('  ');

    // ---- Table 1: 작업개요 ----
    let stepRows = '';
    // 작업단계 추출 (유니크)
    const steps = [...new Set(risks.map(r => r.작업단계).filter(Boolean))];
    // 해당 작업의 기인물 (SIF에서 체크된 것들이 있으면 표시)
    const causes = [...new Set(risks.map(r => r.유해위험요인).filter(Boolean))];

    for (let i = 0; i < Math.max(steps.length, 5); i++) {
      stepRows += `<tr style="font-size:8pt;">
        <td style="${PS.td} text-align:center; height:28px;">${i < steps.length ? (i+1) : ''}</td>
        <td style="${PS.td}" colspan="3">${steps[i]||''}</td>
        <td style="${PS.td}" colspan="2">${risks[i]?.작업단계 ? risks.filter(r=>r.작업단계===steps[i]).map(r=>r.유해위험요인).join(', ') : ''}</td>
        <td style="${PS.td}" colspan="2">${i < causes.length ? causes[i] : ''}</td>
      </tr>`;
    }

    pages += `
    <div style="page-break-before:always; ${PS.font} font-size:10pt; color:#000;">
      <!-- Table 1 결재 헤더 -->
      <table style="${PS.table} margin-bottom:0;">
        <tr>
          <td style="${PS.td} text-align:center; width:60px; font-size:8pt; background:#f0f0f0;" rowspan="2">(승 인)<br>협 력 사</td>
          <td style="${PS.th} width:70px; font-size:8pt;">담 당</td>
          <td style="${PS.th} width:70px; font-size:8pt;">차 장</td>
          <td style="${PS.th} width:70px; font-size:8pt;">부 장</td>
          <td style="${PS.th} font-size:14pt;" rowspan="2" colspan="3">작　업　개　요</td>
          <td style="${PS.td} text-align:center; width:50px; font-size:8pt; background:#f0f0f0;" rowspan="2">(확인)<br>${project.발주처||'발주처'}</td>
        </tr>
        <tr>
          <td style="${PS.td} height:25mm;"></td>
          <td style="${PS.td}"></td>
          <td style="${PS.td}"></td>
        </tr>
      </table>

      <!-- Table 1 본문 -->
      <table style="${PS.table}">
        <tr>
          <td style="${PS.th}" colspan="3">구 분</td>
          <td style="${PS.th}" colspan="5">세 부 내 용</td>
        </tr>
        <tr>
          <td style="${PS.th}" colspan="3">작 업 명</td>
          <td style="${PS.td}" colspan="2">${w.작업명}</td>
          <td style="${PS.th}">회사(부서)명</td>
          <td style="${PS.td}" colspan="2">${project.도급업체}</td>
        </tr>
        <tr>
          <td style="${PS.th}" colspan="3">작업내용</td>
          <td style="${PS.td}" colspan="2">${w.작업내용}</td>
          <td style="${PS.th}">작성일자</td>
          <td style="${PS.td}" colspan="2">${new Date().toISOString().split('T')[0]}</td>
        </tr>
        <tr>
          <td style="${PS.th}" colspan="3">작업 기간(시간)</td>
          <td style="${PS.td}" colspan="2">${w.작업기간_시작||''} ~ ${w.작업기간_종료||''}</td>
          <td style="${PS.th}">작성자</td>
          <td style="${PS.td}" colspan="2">${안전관리자.성명||''}</td>
        </tr>
        <tr>
          <td style="${PS.th}" colspan="3">작업 장소</td>
          <td style="${PS.td}" colspan="2">${w.작업장소}</td>
          <td style="${PS.th}">평가 참여자</td>
          <td style="${PS.td}" colspan="2">${persons.filter(p=>p.역할!=='작업자').map(p=>p.성명).join(', ')}</td>
        </tr>
        <tr>
          <td style="${PS.th}" colspan="3">작업 분류</td>
          <td style="${PS.td} font-size:8pt;" colspan="5">${permitStr}</td>
        </tr>
        <tr>
          <td style="${PS.th}" colspan="3">중점관리사항</td>
          <td style="${PS.td}" colspan="5">${risks.filter(r=>r.위험도_전>=9).map(r=>r.유해위험요인).join(', ')||'-'}</td>
        </tr>
        <tr>
          <td style="${PS.th}" colspan="3">필요한 보호구명</td>
          <td style="${PS.td}" colspan="5">${w.보호구||'안전모, 안전화, 안전조끼'}</td>
        </tr>
        <tr>
          <td style="${PS.th}" colspan="3">투입 중장비명</td>
          <td style="${PS.td}" colspan="5">${w.투입장비||'-'}</td>
        </tr>
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">No</th>
          <th style="${PS.th}" colspan="3">작업단계</th>
          <th style="${PS.th}" colspan="2">작업내용</th>
          <th style="${PS.th}" colspan="2">기인물</th>
        </tr>
        ${stepRows}
      </table>
    </div>`;

    // ---- Table 2: 위험성평가표 ----
    let riskRows = '';
    risks.forEach(r => {
      const scorePost = r.위험도_후;
      const scorePre = r.위험도_전;
      const rc = riskColor(scorePre);
      const rc2 = riskColor(scorePost);
      riskRows += `<tr style="font-size:8pt;">
        <td style="${PS.td} text-align:center;">${r.공정번호}</td>
        <td style="${PS.td}">${r.작업단계}</td>
        <td style="${PS.td}">${r.유해위험요인}</td>
        <td style="${PS.td}">${r.안전조치사항}</td>
        <td style="${PS.td} text-align:center;">${r.가능성_후} <span style="color:#999;">(${r.가능성_전})</span></td>
        <td style="${PS.td} text-align:center;">${r.중대성_후} <span style="color:#999;">(${r.중대성_전})</span></td>
        <td style="${PS.td} text-align:center; font-weight:bold; background:${rc2.bg}; color:${rc2.text};">${scorePost} <span style="color:#999; font-weight:normal;">(${scorePre})</span></td>
        <td style="${PS.td} text-align:center;">□</td>
      </tr>`;
    });

    pages += `
    <div style="page-break-before:always; ${PS.font} font-size:10pt; color:#000;">
      <h1 style="text-align:center; font-size:16pt; font-weight:bold; margin:10px 0 15px; letter-spacing:8px;">위 험 성 평 가 표</h1>
      <table style="${PS.table}">
        <thead>
          <tr style="background:#f0f0f0;">
            <th style="${PS.th} width:70px;">관리번호</th>
            <th style="${PS.th} width:100px;">작업(공정)단계</th>
            <th style="${PS.th}">유해위험요인</th>
            <th style="${PS.th}">안전조치사항</th>
            <th style="${PS.th} width:55px;">가능성<br><span style="font-size:6pt;">(빈도)</span></th>
            <th style="${PS.th} width:55px;">중대성<br><span style="font-size:6pt;">(강도)</span></th>
            <th style="${PS.th} width:55px;">위험성</th>
            <th style="${PS.th} width:45px;">이행<br>확인</th>
          </tr>
        </thead>
        <tbody>
          ${riskRows}
        </tbody>
      </table>
      <p style="font-size:8pt; color:#666; margin-top:5px;">※ 점수표기: 개선 후 (개선 전)</p>
    </div>`;
  });

  // ===== Table 4: 위험성평가 결과확인 (서명) =====
  const allWorkers = persons.filter(p => p.역할 === '작업자');
  let signRows = '';
  const maxRows = Math.max(Math.ceil(allWorkers.length / 3), 10);
  for (let i = 0; i < maxRows; i++) {
    const w1 = allWorkers[i] || {};
    const w2 = allWorkers[i + maxRows] || {};
    const w3 = allWorkers[i + maxRows * 2] || {};
    signRows += `<tr style="font-size:8pt; height:22px;">
      <td style="${PS.td} text-align:center;">${w1.성명 ? i+1 : ''}</td>
      <td style="${PS.td}">${w1.소속||''}</td>
      <td style="${PS.td}">${w1.성명||''}</td>
      <td style="${PS.td}"></td>
      <td style="border:none; width:8px;"></td>
      <td style="${PS.td} text-align:center;">${w2.성명 ? i+1+maxRows : ''}</td>
      <td style="${PS.td}">${w2.소속||''}</td>
      <td style="${PS.td}">${w2.성명||''}</td>
      <td style="${PS.td}"></td>
      <td style="border:none; width:8px;"></td>
      <td style="${PS.td} text-align:center;">${w3.성명 ? i+1+maxRows*2 : ''}</td>
      <td style="${PS.td}">${w3.소속||''}</td>
      <td style="${PS.td}">${w3.성명||''}</td>
      <td style="${PS.td}"></td>
    </tr>`;
  }

  pages += `
  <div style="page-break-before:always; ${PS.font} font-size:10pt; color:#000;">
    <h1 style="text-align:center; font-size:16pt; font-weight:bold; margin:10px 0 15px; letter-spacing:8px;">위 험 성 평 가  결 과  확 인</h1>
    <div style="border:2px solid #000; padding:12px; margin-bottom:15px; font-size:9pt; line-height:1.8;">
      □ 작업 시작 전 관리감독자로부터 유해·위험요인에 대한 정보를 제공 받고 그 내용을 확인 하였으며, 유해·위험작업으로부터 보호를 받을 수 있는 보호구를 지급받고 착용 하였습니다.<br>
      □ 해당 작업에 대한 위험성평가 결과를 확인하고 숙지하였습니다.<br>
      <span style="font-size:8pt; color:#666;">※ 유해·위험요인 개선 요청은 안전관리자에게 직접 제안하실 수 있습니다.</span>
    </div>
    <table style="border-collapse:collapse; width:100%;">
      <tr>
        <th style="${PS.th}">순번</th><th style="${PS.th}">소 속</th><th style="${PS.th}">성 명</th><th style="${PS.th}">서 명</th>
        <td style="border:none; width:8px;"></td>
        <th style="${PS.th}">순번</th><th style="${PS.th}">소 속</th><th style="${PS.th}">성 명</th><th style="${PS.th}">서 명</th>
        <td style="border:none; width:8px;"></td>
        <th style="${PS.th}">순번</th><th style="${PS.th}">소 속</th><th style="${PS.th}">성 명</th><th style="${PS.th}">서 명</th>
      </tr>
      ${signRows}
    </table>
  </div>`;

  container.innerHTML = pages || `<p style="text-align:center; color:#999; padding:40px;">위험성평가 데이터를 먼저 입력하세요 (STEP 3 → STEP 4)</p>`;
}

// ============================================================
// 안전관리계획서 출력 (Excel 양식 정합)
// ============================================================
function renderPlanPrint() {
  const project = Store.getProject();
  const persons = Store.getPersons();
  const works = Store.getWorks();
  const risks = Store.getRisks();
  const container = document.getElementById('print-plan-content');

  const 현장대리인 = persons.find(p => p.역할 === '현장대리인') || {};
  const 안전관리자 = persons.find(p => p.역할 === '안전관리자') || {};
  const 관리감독자들 = persons.filter(p => p.역할 === '관리감독자');
  const 공사감독원 = persons.find(p => p.역할 === '공사감독원') || {};
  const 작업자들 = persons.filter(p => p.역할 === '작업자');

  const permitWorkMap = {};
  PERMITS.forEach(p => { permitWorkMap[p] = works.filter(w => (w.안전허가||[]).includes(p)); });

  const ppeByPermit = {
    '화기작업': ['안전모','보안경','용접면','가죽장갑','안전화','방화복'],
    '일반작업': ['안전모','안전화','안전조끼'],
    '밀폐공간작업': ['안전모','안전화','공기호흡기','안전대','가스측정기'],
    '고소작업': ['안전모','안전화','안전대(Full Body)','수직구명줄'],
    '전기작업': ['안전모','절연장갑','절연화','절연매트'],
    '굴착작업': ['안전모','안전화','안전조끼','안전대'],
    '중장비작업': ['안전모','안전화','안전조끼','귀마개'],
    '잠수작업': ['안전모','구명조끼','안전화'],
    '방사선작업': ['안전모','안전화','방사선측정기','보안경'],
  };
  const allPPE = new Set();
  works.forEach(w => (w.안전허가||[]).forEach(p => (ppeByPermit[p]||[]).forEach(ppe => allPPE.add(ppe))));

  // ===== 페이지 생성 헬퍼 =====
  const page = (content, landscape = false) =>
    `<div class="preview-page${landscape?' landscape':''}" style="${PS.font} font-size:10pt; color:#000;">${content}</div>`;

  container.innerHTML = [
    // ===== 표지 =====
    page(`
      <div style="display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; min-height:250mm;">
        <h1 style="font-size:28pt; font-weight:bold; margin-bottom:50px; letter-spacing:10px;">안 전 관 리 계 획 서</h1>
        <table style="border-collapse:collapse; width:75%; margin-bottom:40px; font-size:11pt;">
          <tr><td style="${PS.th} width:35%; padding:12px;">공 사 명</td><td style="${PS.td} padding:12px;">${project.공사명}</td></tr>
          <tr><td style="${PS.th} padding:12px;">공 사 기 간</td><td style="${PS.td} padding:12px;">${project.공사기간_시작} ~ ${project.공사기간_종료} (${project.공사일수}일간)</td></tr>
          <tr><td style="${PS.th} padding:12px;">도 급 금 액</td><td style="${PS.td} padding:12px;">${formatNumber(project.도급금액)} 원 (부가세 포함)</td></tr>
          <tr><td style="${PS.th} padding:12px;">안전관리비</td><td style="${PS.td} padding:12px;">${formatNumber(project.안전관리비)} 원</td></tr>
        </table>
        <p style="font-size:12pt; margin-bottom:40px;">${project.발주처 || '발주처'}장 귀하</p>
        <p style="font-size:16pt; font-weight:bold; margin-bottom:30px;">${project.도급업체}</p>
        <table style="border-collapse:collapse; font-size:10pt;">
          <tr><td style="${PS.th}">구 분</td><td style="${PS.th} width:80px;">작성자</td><td style="${PS.th} width:80px;">검토자</td><td style="${PS.th} width:80px;">승인자</td></tr>
          <tr><td style="${PS.th}">직 책</td><td style="${PS.td} text-align:center;">${안전관리자.직책||'안전관리자'}</td><td style="${PS.td} text-align:center;">${관리감독자들[0]?.직책||''}</td><td style="${PS.td} text-align:center;">${현장대리인.직책||'현장대리인'}</td></tr>
          <tr><td style="${PS.th}">성 명</td><td style="${PS.td} text-align:center;">${안전관리자.성명||''}</td><td style="${PS.td} text-align:center;">${관리감독자들[0]?.성명||''}</td><td style="${PS.td} text-align:center;">${현장대리인.성명||''}</td></tr>
          <tr><td style="${PS.th}">서 명</td><td style="${PS.td} height:30mm;"></td><td style="${PS.td}"></td><td style="${PS.td}"></td></tr>
        </table>
      </div>
    `),

    // ===== 목차 =====
    page(`
      <h2 style="font-size:16pt; font-weight:bold; text-align:center; margin-bottom:30px;">목　　차</h2>
      <table style="width:75%; margin:0 auto; font-size:11pt; line-height:2.5;">
        ${[
          ['1. 안전보건 목표 및 경영방침',''],
          ['2. 공사개요',''],
          ['3. 안전관리비 사용계획',''],
          ['4. 안전관리 조직',''],
          ['5. 비상시 인원동원 체계 및 조치계획',''],
          ['5-1. 사고보고 체계도',''],
          ['6. 안전회의 및 안전교육',''],
          ['7. 안전순시 및 점검계획',''],
          ['8. 안전시설물 설치 계획',''],
          ['9. 개인보호구 지급 계획',''],
          ['10. 산안법 대상적용 검토서',''],
          ['11. 세부작업 공정표',''],
          ['12. 위험성평가(JSA)',''],
          ['13. 유해·위험기계기구 방호조치 계획',''],
          ['14. 착공전 안전보건 회의록',''],
        ].map(([title]) => `<tr><td>${title}</td></tr>`).join('')}
      </table>
    `),

    // ===== 1장. 안전보건 목표 =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:20px;">1. 안전보건 목표 및 경영방침</h2>
      <div style="border:2px solid #000; padding:25px; margin-bottom:20px; text-align:center;">
        <h3 style="font-size:13pt; margin-bottom:15px;">안전보건 목표</h3>
        <p style="font-size:18pt; font-weight:bold; color:#1d4ed8; margin:25px 0;">"${project.안전보건목표 || '무사고·무재해 달성'}"</p>
      </div>
      <div style="border:2px solid #000; padding:20px;">
        <h3 style="font-size:12pt; margin-bottom:12px;">안전보건 경영방침</h3>
        <ol style="font-size:10pt; line-height:2.2; padding-left:20px;">
          <li>본 공사의 모든 작업은 안전을 최우선으로 하여 무사고·무재해를 목표로 한다.</li>
          <li>전 근로자에 대한 안전보건교육을 철저히 실시한다.</li>
          <li>작업 전 위험성평가를 실시하고, 위험요인에 대한 안전대책을 수립·이행한다.</li>
          <li>안전보건 관계법령 및 발주처 안전보건 규정을 준수한다.</li>
          <li>안전보호구를 지급하고 착용을 의무화한다.</li>
          <li>작업환경 개선 및 근로자 건강관리를 적극 실천한다.</li>
        </ol>
      </div>
    `),

    // ===== 2장. 공사개요 =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">2. 공사개요</h2>
      <table style="${PS.table}">
        <tr><td style="${PS.th} width:25%;">2-1. 사업의 목적</td><td style="${PS.td}" colspan="3">${project.공사목적}</td></tr>
        <tr><td style="${PS.th}">2-2. 관련 설비</td><td style="${PS.td}" colspan="3">${project.관련설비}</td></tr>
        <tr><td style="${PS.th}">2-3. 작업 현장</td><td style="${PS.td}" colspan="3">${project.작업장소}</td></tr>
        <tr>
          <td style="${PS.th}">발주처</td><td style="${PS.td}">${project.발주처} ${project.발주처부서||''}</td>
          <td style="${PS.th}">도급업체</td><td style="${PS.td}">${project.도급업체}</td>
        </tr>
        <tr>
          <td style="${PS.th}">공사기간</td><td style="${PS.td}">${project.공사기간_시작} ~ ${project.공사기간_종료} (${project.공사일수}일)</td>
          <td style="${PS.th}">도급금액</td><td style="${PS.td}">${formatNumber(project.도급금액)} 원</td>
        </tr>
      </table>
      <h3 style="font-size:12pt; font-weight:bold; margin:20px 0 10px;">2-4. 공종별 작업내용</h3>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">공정No</th><th style="${PS.th}">작업명</th><th style="${PS.th}">작업내용</th><th style="${PS.th}">작업장소</th><th style="${PS.th}">인원</th>
        </tr>
        ${works.map(w => `<tr>
          <td style="${PS.td} text-align:center;">${w.공정번호}</td>
          <td style="${PS.td}">${w.작업명}</td>
          <td style="${PS.td}">${w.작업내용}</td>
          <td style="${PS.td}">${w.작업장소}</td>
          <td style="${PS.td} text-align:center;">${w.투입인원}명</td>
        </tr>`).join('')}
      </table>
    `),

    // ===== 3장. 안전관리비 =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">3. 안전관리비 사용계획</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;"><th style="${PS.th}" colspan="2">항 목</th><th style="${PS.th} width:30%;">금 액</th></tr>
        <tr><td style="${PS.th} text-align:center;" rowspan="2">재료비</td><td style="${PS.td}">지입</td><td style="${PS.td} text-align:right;">${formatNumber(project.재료비_지입)} 원</td></tr>
        <tr><td style="${PS.td}">사급/관급</td><td style="${PS.td} text-align:right;">${formatNumber(project.재료비_사급)} 원</td></tr>
        <tr><td style="${PS.th} text-align:center;" rowspan="2">노무비</td><td style="${PS.td}">직접노무비</td><td style="${PS.td} text-align:right;">${formatNumber(project.직접노무비)} 원</td></tr>
        <tr><td style="${PS.td}">간접노무비</td><td style="${PS.td} text-align:right;">${formatNumber(project.간접노무비)} 원</td></tr>
        <tr style="background:#dbeafe;"><td style="${PS.th}" colspan="2">계상 안전관리비</td><td style="${PS.td} text-align:right; font-weight:bold; font-size:12pt;">${formatNumber(project.안전관리비)} 원</td></tr>
      </table>
      <p style="margin-top:8px; font-size:8pt; color:#666;">※ 산업안전보건법 시행규칙 별표6에 의거, 대상액(재료비_지입+직접노무비) × 요율 × 1.2 산출</p>
    `),

    // ===== 4장. 안전관리 조직 =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">4. 안전관리 조직</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}" colspan="3">도급업체 (${project.도급업체})</th>
          <th style="${PS.th}" colspan="3">발주처 (${project.발주처})</th>
        </tr>
        <tr>
          <th style="${PS.th}">구 분</th><th style="${PS.th}">성 명</th><th style="${PS.th}">연락처</th>
          <th style="${PS.th}">구 분</th><th style="${PS.th}">성 명</th><th style="${PS.th}">연락처</th>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">안전보건관리책임자<br>(현장대리인)</td>
          <td style="${PS.td} text-align:center;">${현장대리인.성명||''}<br><span style="font-size:8pt;">${현장대리인.직책||''}</span></td>
          <td style="${PS.td} text-align:center;">${현장대리인.연락처||''}</td>
          <td style="${PS.td} text-align:center;">공사감독원</td>
          <td style="${PS.td} text-align:center;">${공사감독원.성명||''}<br><span style="font-size:8pt;">${공사감독원.직책||''}</span></td>
          <td style="${PS.td} text-align:center;">${공사감독원.연락처||''}</td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">관리감독자</td>
          <td style="${PS.td} text-align:center;">${관리감독자들.map(g=>g.성명).join(', ')||''}</td>
          <td style="${PS.td} text-align:center;">${관리감독자들.map(g=>g.연락처).join(', ')||''}</td>
          <td style="${PS.td}" colspan="3"></td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">안전관리자</td>
          <td style="${PS.td} text-align:center;">${안전관리자.성명||''}<br><span style="font-size:8pt;">${안전관리자.직책||''}</span></td>
          <td style="${PS.td} text-align:center;">${안전관리자.연락처||''}</td>
          <td style="${PS.td}" colspan="3"></td>
        </tr>
      </table>
      <h3 style="font-size:12pt; font-weight:bold; margin:20px 0 10px;">조직도</h3>
      <div style="border:2px solid #000; padding:20px; text-align:center;">
        <div style="display:inline-block; border:2px solid #1d4ed8; padding:10px 25px; background:#dbeafe; font-weight:bold;">
          ${현장대리인.성명||'현장대리인'}<br><span style="font-size:8pt;">(안전보건관리책임자)</span>
        </div>
        <div style="margin:8px 0; font-size:20pt;">│</div>
        <div style="display:flex; justify-content:center; gap:30px;">
          <div style="border:2px solid #059669; padding:8px 20px; background:#dcfce7;">
            ${안전관리자.성명||'안전관리자'}<br><span style="font-size:8pt;">(안전관리자)</span>
          </div>
          ${관리감독자들.map(g => `
            <div style="border:2px solid #d97706; padding:8px 20px; background:#fef3c7;">
              ${g.성명}<br><span style="font-size:8pt;">(관리감독자)</span>
            </div>
          `).join('')}
        </div>
        <div style="margin:8px 0; font-size:20pt;">│</div>
        <div style="display:inline-block; border:1px solid #6b7280; padding:6px 20px; background:#f3f4f6;">
          작업자 ${작업자들.length}명
        </div>
      </div>
    `),

    // ===== 5장. 비상시 인원동원 체계 =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">5. 비상시 인원동원 체계 및 조치계획</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">위험발생 상황</th>
          <th style="${PS.th} width:80px;">동원인원(명)</th>
          <th style="${PS.th}">조 치 내 용</th>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center; font-weight:bold;">재해·사고 발생</td>
          <td style="${PS.td} text-align:center;">${persons.length}</td>
          <td style="${PS.td}">① 사고 목격 즉시 작업 중지<br>② 부상자 응급조치 및 119 호출<br>③ 관리감독자 → 안전관리자 → 현장대리인 보고<br>④ 2차 사고 방지 안전조치</td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center; font-weight:bold;">화재·폭발</td>
          <td style="${PS.td} text-align:center;">${persons.length}</td>
          <td style="${PS.td}">① 화재경보 발령, 119 신고<br>② 초기 소화 시도 (소화기, 방화포)<br>③ 전원 대피, 인원 파악<br>④ 가스·전기 차단</td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center; font-weight:bold;">추락 사고</td>
          <td style="${PS.td} text-align:center;">${persons.length}</td>
          <td style="${PS.td}">① 추가 추락 방지 조치<br>② 부상자 무리한 이동 금지<br>③ 119 호출 및 응급처치<br>④ 사고현장 보존</td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center; font-weight:bold;">질식·중독</td>
          <td style="${PS.td} text-align:center;">${persons.length}</td>
          <td style="${PS.td}">① 밀폐공간 즉시 환기<br>② 공기호흡기 착용 후 구출<br>③ 무리한 진입 금지<br>④ 119 호출 및 응급처치</td>
        </tr>
      </table>
    `),

    // ===== 5-1장. 사고보고 체계도 =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">5-1. 사고보고 체계도</h2>
      <div style="border:2px solid #000; padding:20px;">
        <div style="text-align:center; margin-bottom:15px;">
          <div style="display:inline-block; background:#fecaca; border:2px solid #dc2626; padding:10px 30px; font-weight:bold; font-size:14pt;">사고 발생</div>
        </div>
        <div style="text-align:center; font-size:20pt; margin:5px 0;">▼</div>
        <div style="text-align:center; margin-bottom:15px;">
          <div style="display:inline-block; background:#fef08a; border:2px solid #ca8a04; padding:8px 20px; font-weight:bold;">현장 응급처치 / 2차 재해 방지</div>
        </div>
        <div style="display:flex; justify-content:space-around; margin-top:15px;">
          <div style="border:2px solid #000; padding:15px; width:45%;">
            <h4 style="font-weight:bold; text-align:center; margin-bottom:10px; background:#dbeafe; padding:5px;">대내보고</h4>
            <table style="width:100%; border-collapse:collapse; font-size:9pt;">
              ${persons.filter(p => p.역할 !== '작업자').map(p => `
                <tr><td style="${PS.td} background:#f9f9f9;">${p.역할}</td><td style="${PS.td}">${p.성명}</td><td style="${PS.td}">${p.연락처}</td></tr>
              `).join('')}
            </table>
          </div>
          <div style="border:2px solid #000; padding:15px; width:45%;">
            <h4 style="font-weight:bold; text-align:center; margin-bottom:10px; background:#fecaca; padding:5px;">대외보고</h4>
            <table style="width:100%; border-collapse:collapse; font-size:9pt;">
              <tr><td style="${PS.td} background:#f9f9f9;">소방서</td><td style="${PS.td}">119</td></tr>
              <tr><td style="${PS.td} background:#f9f9f9;">경찰서</td><td style="${PS.td}">112</td></tr>
              <tr><td style="${PS.td} background:#f9f9f9;">산업안전공단</td><td style="${PS.td}">1644-4544</td></tr>
              <tr><td style="${PS.td} background:#f9f9f9;">근로감독관</td><td style="${PS.td}"></td></tr>
            </table>
          </div>
        </div>
      </div>
    `),

    // ===== 6장. 안전회의 및 안전교육 (landscape) =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">6. 안전회의 및 안전교육</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">구 분</th><th style="${PS.th}">회의·교육 내용</th><th style="${PS.th}">주 관</th><th style="${PS.th}">대상자</th><th style="${PS.th}">실시주기</th><th style="${PS.th}">비 고</th>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">TBM<br>(작업전 안전교육)</td>
          <td style="${PS.td}">당일 작업내용, 위험요인, 안전대책, 건강상태 확인</td>
          <td style="${PS.td} text-align:center;">${project.도급업체}</td>
          <td style="${PS.td} text-align:center;">당일 작업자</td>
          <td style="${PS.td} text-align:center;">매일(작업 전)</td>
          <td style="${PS.td}"></td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">착공전 안전보건회의</td>
          <td style="${PS.td}">안전관리계획서 검토, 위험성평가 결과 공유, 비상조치계획</td>
          <td style="${PS.td} text-align:center;">${project.도급업체}</td>
          <td style="${PS.td} text-align:center;">전원</td>
          <td style="${PS.td} text-align:center;">착공 시</td>
          <td style="${PS.td}"></td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">작업변경 시 교육</td>
          <td style="${PS.td}">변경 작업내용, 추가 위험요인, 안전조치사항</td>
          <td style="${PS.td} text-align:center;">${project.도급업체}</td>
          <td style="${PS.td} text-align:center;">해당 작업자</td>
          <td style="${PS.td} text-align:center;">작업변경 시</td>
          <td style="${PS.td}"></td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">특별안전보건교육</td>
          <td style="${PS.td}">${works.flatMap(w=>w.안전허가||[]).filter((v,i,a)=>a.indexOf(v)===i).join(', ')} 관련 특별교육</td>
          <td style="${PS.td} text-align:center;">${project.도급업체}</td>
          <td style="${PS.td} text-align:center;">해당 작업자</td>
          <td style="${PS.td} text-align:center;">작업 전 16H</td>
          <td style="${PS.td}"></td>
        </tr>
      </table>
    `, true),

    // ===== 7장. 안전순시 및 점검계획 (landscape) =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">7. 안전순시 및 점검계획</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">No</th><th style="${PS.th}">점검종류</th><th style="${PS.th}">안전순시자</th><th style="${PS.th}">점검내용</th><th style="${PS.th}">점검주기</th><th style="${PS.th}">비고</th>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">1</td>
          <td style="${PS.td}">일일 안전점검</td>
          <td style="${PS.td}">${안전관리자.성명||'안전관리자'}</td>
          <td style="${PS.td}">작업장 상태, 안전시설물, 보호구 착용, 안전작업허가서 확인</td>
          <td style="${PS.td} text-align:center;">매일</td>
          <td style="${PS.td}"></td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">2</td>
          <td style="${PS.td}">주간 안전순시</td>
          <td style="${PS.td}">${현장대리인.성명||'현장대리인'}</td>
          <td style="${PS.td}">안전관리 전반, 위험작업 관리상태, 안전교육 이행상태</td>
          <td style="${PS.td} text-align:center;">매주</td>
          <td style="${PS.td}"></td>
        </tr>
        <tr>
          <td style="${PS.td} text-align:center;">3</td>
          <td style="${PS.td}">장비 사용전 점검</td>
          <td style="${PS.td}">관리감독자</td>
          <td style="${PS.td}">장비 작동상태, 안전장치, 자격 확인</td>
          <td style="${PS.td} text-align:center;">사용 전</td>
          <td style="${PS.td}"></td>
        </tr>
      </table>
    `, true),

    // ===== 8~9장. 안전시설물 + 보호구 (landscape) =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">8. 안전시설물 설치 계획</h2>
      <table style="${PS.table} margin-bottom:20px;">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">안전시설물</th><th style="${PS.th}">규 격</th><th style="${PS.th}">수량</th><th style="${PS.th}">설치장소</th>
        </tr>
        ${permitWorkMap['고소작업']?.length ? `<tr><td style="${PS.td}">안전난간대</td><td style="${PS.td}">1.2m 이상</td><td style="${PS.td} text-align:center;">1식</td><td style="${PS.td}">${permitWorkMap['고소작업'].map(w=>w.작업장소).join(', ')}</td></tr>` : ''}
        ${permitWorkMap['고소작업']?.length ? `<tr><td style="${PS.td}">안전네트</td><td style="${PS.td}">10mm 이상</td><td style="${PS.td} text-align:center;">1식</td><td style="${PS.td}">${permitWorkMap['고소작업'].map(w=>w.작업장소).join(', ')}</td></tr>` : ''}
        ${permitWorkMap['화기작업']?.length ? `<tr><td style="${PS.td}">소화기</td><td style="${PS.td}">ABC 3.3kg</td><td style="${PS.td} text-align:center;">${permitWorkMap['화기작업'].length}개</td><td style="${PS.td}">${permitWorkMap['화기작업'].map(w=>w.작업장소).join(', ')}</td></tr>` : ''}
        ${permitWorkMap['밀폐공간작업']?.length ? `<tr><td style="${PS.td}">환기팬</td><td style="${PS.td}">축류형</td><td style="${PS.td} text-align:center;">1대</td><td style="${PS.td}">${permitWorkMap['밀폐공간작업'].map(w=>w.작업장소).join(', ')}</td></tr>` : ''}
        ${permitWorkMap['전기작업']?.length ? `<tr><td style="${PS.td}">절연방호구</td><td style="${PS.td}">7kV 이상</td><td style="${PS.td} text-align:center;">1식</td><td style="${PS.td}">${permitWorkMap['전기작업'].map(w=>w.작업장소).join(', ')}</td></tr>` : ''}
        <tr><td style="${PS.td}">안전표지판</td><td style="${PS.td}">반사형</td><td style="${PS.td} text-align:center;">1식</td><td style="${PS.td}">현장 출입구, 각 작업구역</td></tr>
      </table>

      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">9. 개인보호구 지급 계획</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">보호구명</th><th style="${PS.th}">규 격</th><th style="${PS.th}">수량</th><th style="${PS.th}">지급시기</th>
        </tr>
        ${[...allPPE].map(ppe => `<tr>
          <td style="${PS.td}">${ppe}</td>
          <td style="${PS.td}">KCs 인증</td>
          <td style="${PS.td} text-align:center;">${persons.length}개</td>
          <td style="${PS.td}">작업 투입 전</td>
        </tr>`).join('')}
      </table>
    `, true),

    // ===== 10장. 산안법 대상적용 검토서 =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">10. 산안법 대상적용 검토서</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th} width:30px;">No</th><th style="${PS.th}">주요 검토 대상</th><th style="${PS.th}">관련 규정</th><th style="${PS.th} width:60px;">검토결과</th>
        </tr>
        ${[
          ['안전보건관리체제','법 제15~20조', works.length>0],
          ['안전보건교육','법 제29조', true],
          ['안전보건표지','법 제37조', true],
          ['안전검사','법 제36조', permitWorkMap['중장비작업']?.length>0],
          ['물질안전보건자료','법 제110~116조', permitWorkMap['화기작업']?.length>0],
          ['근로자 건강진단','법 제129~132조', true],
          ['안전보건 규칙 준수','규칙 제2편', true],
          ['유해·위험 방지 계획서','법 제42조', false],
          ['건설업 산재예방 지도','법 제73조', true],
          ['안전관리자 선임','법 제17조', true],
          ['관리감독자 지정','법 제16조', true],
          ['위험성평가 실시','법 제36조', true],
          ['밀폐공간 작업 프로그램','규칙 제619조', permitWorkMap['밀폐공간작업']?.length>0],
          ['청력보존 프로그램','규칙 제517조', false],
        ].map((item, i) => `<tr>
          <td style="${PS.td} text-align:center;">${i+1}</td>
          <td style="${PS.td}">${item[0]}</td>
          <td style="${PS.td}">${item[1]}</td>
          <td style="${PS.td} text-align:center; font-weight:bold; color:${item[2]?'#166534':'#991b1b'};">${item[2]?'○':'×'}</td>
        </tr>`).join('')}
      </table>
    `),

    // ===== 11장. 공정표 (landscape) =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:5px;">11. 세부작업 공정표</h2>
      <p style="font-size:9pt; margin-bottom:10px;">${project.공사명} [작업일수 : ${project.공사일수}일]</p>
      <table style="${PS.table} font-size:8pt;">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th} width:50px;">공정No</th>
          <th style="${PS.th}">작업명</th>
          <th style="${PS.th} width:80px;">시작일</th>
          <th style="${PS.th} width:80px;">종료일</th>
          <th style="${PS.th} width:40px;">일수</th>
          <th style="${PS.th} width:40px;">인원</th>
          <th style="${PS.th}">안전허가유형</th>
          <th style="${PS.th}">투입장비</th>
        </tr>
        ${works.map(w => `<tr>
          <td style="${PS.td} text-align:center;">${w.공정번호}</td>
          <td style="${PS.td}">${w.작업명}</td>
          <td style="${PS.td} text-align:center;">${w.작업기간_시작||''}</td>
          <td style="${PS.td} text-align:center;">${w.작업기간_종료||''}</td>
          <td style="${PS.td} text-align:center;">${Store.calcDays(w.작업기간_시작, w.작업기간_종료)||'-'}</td>
          <td style="${PS.td} text-align:center;">${w.투입인원}</td>
          <td style="${PS.td}">${(w.안전허가||[]).join(', ')}</td>
          <td style="${PS.td}">${w.투입장비||''}</td>
        </tr>`).join('')}
      </table>
    `, true),

    // ===== 12장. 위험성평가 요약 =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">12. 위험성평가(JSA) 및 작업공정별 주요 안전보건대책</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">No</th><th style="${PS.th}">작업내용</th><th style="${PS.th}">예상위험</th><th style="${PS.th}">주요 안전대책</th>
        </tr>
        ${works.map((w, i) => {
          const wRisks = risks.filter(r => r.workId === w.id).sort((a,b) => b.위험도_전 - a.위험도_전);
          return `<tr>
            <td style="${PS.td} text-align:center;">${i+1}</td>
            <td style="${PS.td}">${w.작업명}</td>
            <td style="${PS.td}">${wRisks.slice(0,3).map(r => '· '+r.유해위험요인).join('<br>')||'-'}</td>
            <td style="${PS.td}">${wRisks.slice(0,3).map(r => '· '+r.안전조치사항).join('<br>')||'-'}</td>
          </tr>`;
        }).join('')}
      </table>
      <p style="margin-top:8px; font-size:8pt; color:#666;">※ 위험성평가(JSA) 상세내용은 별도 첨부</p>
    `, true),

    // ===== 13장. 유해·위험기계기구 (landscape) =====
    page(`
      <h2 style="font-size:14pt; font-weight:bold; margin-bottom:15px;">13. 유해·위험기계기구 방호조치 계획</h2>
      <table style="${PS.table}">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}">기계·기구명</th><th style="${PS.th}">규 격</th><th style="${PS.th}">방호조치</th><th style="${PS.th}">사용 공정</th><th style="${PS.th}">안전확인</th>
        </tr>
        ${permitWorkMap['화기작업']?.length ? `<tr><td style="${PS.td}">용접기/절단기</td><td style="${PS.td}">교류아크</td><td style="${PS.td}">자동전격방지장치 부착</td><td style="${PS.td}">${permitWorkMap['화기작업'].map(w=>w.작업명).join(', ')}</td><td style="${PS.td} text-align:center;">□</td></tr>` : ''}
        ${permitWorkMap['중장비작업']?.length ? `<tr><td style="${PS.td}">크레인/중장비</td><td style="${PS.td}"></td><td style="${PS.td}">과부하방지장치, 신호수 배치</td><td style="${PS.td}">${permitWorkMap['중장비작업'].map(w=>w.작업명).join(', ')}</td><td style="${PS.td} text-align:center;">□</td></tr>` : ''}
        ${permitWorkMap['전기작업']?.length ? `<tr><td style="${PS.td}">전동공구</td><td style="${PS.td}"></td><td style="${PS.td}">이중절연, 누전차단기</td><td style="${PS.td}">${permitWorkMap['전기작업'].map(w=>w.작업명).join(', ')}</td><td style="${PS.td} text-align:center;">□</td></tr>` : ''}
        ${permitWorkMap['굴착작업']?.length ? `<tr><td style="${PS.td}">굴착기</td><td style="${PS.td}"></td><td style="${PS.td}">유도자 배치, 접근금지 조치</td><td style="${PS.td}">${permitWorkMap['굴착작업'].map(w=>w.작업명).join(', ')}</td><td style="${PS.td} text-align:center;">□</td></tr>` : ''}
        ${permitWorkMap['밀폐공간작업']?.length ? `<tr><td style="${PS.td}">가스측정기</td><td style="${PS.td}">복합가스</td><td style="${PS.td}">작업 전 측정, 환기 확인</td><td style="${PS.td}">${permitWorkMap['밀폐공간작업'].map(w=>w.작업명).join(', ')}</td><td style="${PS.td} text-align:center;">□</td></tr>` : ''}
        ${permitWorkMap['고소작업']?.length ? `<tr><td style="${PS.td}">고소작업대</td><td style="${PS.td}"></td><td style="${PS.td}">안전대 부착설비, 승강방호장치</td><td style="${PS.td}">${permitWorkMap['고소작업'].map(w=>w.작업명).join(', ')}</td><td style="${PS.td} text-align:center;">□</td></tr>` : ''}
      </table>
    `, true),

    // ===== 14장. 착공전 안전보건 회의록 =====
    page(`
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px;">
        <h2 style="font-size:14pt; font-weight:bold;">착공전 안전보건 회의록</h2>
        <table style="border-collapse:collapse;">
          <tr>
            <td style="${PS.th} font-size:8pt;">공사감독</td>
            <td style="${PS.th} font-size:8pt;">차장</td>
            <td style="${PS.th} font-size:8pt;">실장</td>
          </tr>
          <tr>
            <td style="${PS.td} width:22mm; height:18mm; text-align:center; font-size:8pt;">${공사감독원.성명||''}</td>
            <td style="${PS.td} width:22mm;"></td>
            <td style="${PS.td} width:22mm;"></td>
          </tr>
        </table>
      </div>

      <table style="${PS.table} margin-bottom:10px; font-size:9pt;">
        <tr>
          <td style="${PS.th} width:15%;">일 시</td>
          <td style="${PS.td}">${project.공사기간_시작||''}</td>
          <td style="${PS.th} width:15%;">장 소</td>
          <td style="${PS.td}">${project.작업장소}</td>
        </tr>
        <tr>
          <td style="${PS.th}">공사명</td>
          <td style="${PS.td}" colspan="3">${project.공사명}</td>
        </tr>
        <tr>
          <td style="${PS.th}">회사명</td>
          <td style="${PS.td}" colspan="3">${project.도급업체}</td>
        </tr>
      </table>

      <table style="${PS.table} font-size:8pt;">
        <tr><td style="${PS.section}" colspan="4">회 의 내 용</td></tr>
        <tr><td style="${PS.th}">No</td><td style="${PS.th}">항 목</td><td style="${PS.th} width:40px;">확인</td><td style="${PS.th}">비고</td></tr>
        ${[
          '유해·위험정보 제공 및 안전보건 조치사항 확인',
          '작업절차, 작업방법, 안전보건 수칙 확인',
          '재료·시공 관련 자료 확인',
          '고위험·중점관리 대상 작업 확인',
          '위험성평가 결과 공유 및 안전대책 확인',
          '안전관리 조직 편성 및 역할 분담',
          '비상연락체계 및 비상조치계획 확인',
          '안전보건교육 계획 확인',
        ].map((item, i) => `<tr>
          <td style="${PS.td} text-align:center;">${i+1}</td>
          <td style="${PS.td}">${item}</td>
          <td style="${PS.td} text-align:center;">□</td>
          <td style="${PS.td}"></td>
        </tr>`).join('')}
      </table>

      <h4 style="font-size:10pt; font-weight:bold; margin:15px 0 8px;">참석자 서명</h4>
      <table style="${PS.table} font-size:8pt;">
        <tr style="background:#f0f0f0;">
          <th style="${PS.th}" colspan="3">${project.발주처||'발주처'}</th>
          <th style="${PS.th}" colspan="3">${project.도급업체||'시공회사'}</th>
        </tr>
        <tr>
          <th style="${PS.th}">직책</th><th style="${PS.th}">성명</th><th style="${PS.th}">서명</th>
          <th style="${PS.th}">직책</th><th style="${PS.th}">성명</th><th style="${PS.th}">서명</th>
        </tr>
        ${(() => {
          const clients = persons.filter(p => p.역할 === '공사감독원');
          const contractors = persons.filter(p => ['현장대리인','안전관리자','관리감독자'].includes(p.역할));
          const maxLen = Math.max(clients.length, contractors.length, 3);
          let rows = '';
          for (let i = 0; i < maxLen; i++) {
            const c = clients[i] || {};
            const s = contractors[i] || {};
            rows += `<tr>
              <td style="${PS.td}">${c.직책||''}</td><td style="${PS.td}">${c.성명||''}</td><td style="${PS.td} width:60px;"></td>
              <td style="${PS.td}">${s.역할||''}</td><td style="${PS.td}">${s.성명||''}</td><td style="${PS.td} width:60px;"></td>
            </tr>`;
          }
          return rows;
        })()}
      </table>
    `),

  ].join('');
}

// ============================================================
// 데이터 백업/복원
// ============================================================
function exportData() {
  const json = Store.exportAll();
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `안전관리_백업_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    if (Store.importAll(e.target.result)) { alert('복원 완료'); location.reload(); }
    else { alert('복원 실패: 파일 형식 오류'); }
  };
  reader.readAsText(file);
}

// ============================================================
// 샘플데이터 (안전관리계획서 = 전체, 위험성평가 = 공정+위험만)
// ============================================================
const SAMPLE_PROJECT = {
  공사명:'분당발전본부 제1호기 발전기 정비편의시설 설치공사',
  발주처:'한국남동발전(주)', 발주처부서:'분당발전본부 정비처',
  도급업체:'대한설비건설(주)',
  공사기간_시작:'2025-04-14', 공사기간_종료:'2025-07-13', 공사일수:91,
  도급금액:198000000, 재료비_지입:45000000, 재료비_사급:32000000,
  직접노무비:78000000, 간접노무비:15600000, 안전관리비:4348800,
  공사목적:'제1호기 발전기 정비 시 작업자 편의 및 안전성 향상을 위한 정비편의시설(비계, 작업대, 환기설비) 설치',
  작업장소:'분당발전본부 제1호기 3F 터빈층 및 4F 발전기층',
  관련설비:'제1호기 발전기, 터빈, 환기설비, 배관설비, 전기배전반',
  안전보건목표:'무사고·무재해 달성 및 안전작업문화 정착'
};
const SAMPLE_PERSONS = [
  {id:'p1',역할:'현장대리인',성명:'김건설',직책:'현장소장',연락처:'010-1234-5678',소속:'대한설비건설(주)'},
  {id:'p2',역할:'안전관리자',성명:'이안전',직책:'안전과장',연락처:'010-2345-6789',소속:'대한설비건설(주)'},
  {id:'p3',역할:'관리감독자',성명:'박관리',직책:'공무팀장',연락처:'010-3456-7890',소속:'대한설비건설(주)'},
  {id:'p4',역할:'공사감독원',성명:'최감독',직책:'정비처 과장',연락처:'010-4567-8901',소속:'한국남동발전(주)'},
  {id:'p5',역할:'작업자',성명:'정철수',직책:'용접공',연락처:'010-5555-1111',소속:'대한설비건설(주)'},
  {id:'p6',역할:'작업자',성명:'강민수',직책:'배관공',연락처:'010-5555-2222',소속:'대한설비건설(주)'},
  {id:'p7',역할:'작업자',성명:'윤상호',직책:'전기공',연락처:'010-5555-3333',소속:'대한설비건설(주)'},
  {id:'p8',역할:'작업자',성명:'임재호',직책:'철골공',연락처:'010-5555-4444',소속:'대한설비건설(주)'},
  {id:'p9',역할:'작업자',성명:'한동훈',직책:'비계공',연락처:'010-5555-5555',소속:'대한설비건설(주)'},
  {id:'p10',역할:'작업자',성명:'오세진',직책:'잡공',연락처:'010-5555-6666',소속:'대한설비건설(주)'},
];
const SAMPLE_WORKS = [
  {id:'w1',공정번호:'1.0',작업명:'비계 설치',작업내용:'터빈층 및 발전기층 정비용 비계 설치 (3단 높이, 안전난간 포함)',작업장소:'3F 터빈층',작업기간_시작:'2025-04-14',작업기간_종료:'2025-04-25',투입인원:4,투입장비:'비계자재, 전동드릴',보호구:'안전모, 안전대, 안전화',안전허가:['일반작업','고소작업']},
  {id:'w2',공정번호:'2.0',작업명:'철골구조물 용접',작업내용:'정비편의시설 철골프레임 제작 및 현장 용접, 볼트 체결',작업장소:'4F 발전기층',작업기간_시작:'2025-04-28',작업기간_종료:'2025-05-16',투입인원:3,투입장비:'아크용접기, 산소절단기, 그라인더',보호구:'안전모, 용접면, 가죽장갑, 안전화',안전허가:['화기작업','고소작업']},
  {id:'w3',공정번호:'3.0',작업명:'전기배선 공사',작업내용:'조명설비 및 전기배전반 결선, 접지공사, 케이블 포설',작업장소:'3F~4F 전기실',작업기간_시작:'2025-05-19',작업기간_종료:'2025-06-06',투입인원:2,투입장비:'전동공구, 케이블드럼',보호구:'안전모, 절연장갑, 절연화',안전허가:['전기작업']},
  {id:'w4',공정번호:'4.0',작업명:'환기설비 설치',작업내용:'밀폐구역 환기덕트 설치 및 팬 연결, 가동시험',작업장소:'3F 터빈층 밀폐구역',작업기간_시작:'2025-06-09',작업기간_종료:'2025-06-27',투입인원:3,투입장비:'환기팬, 덕트자재, 리프트',보호구:'안전모, 공기호흡기, 안전대, 안전화',안전허가:['밀폐공간작업','고소작업']},
  {id:'w5',공정번호:'5.0',작업명:'마감 및 정리',작업내용:'비계 해체, 잔재물 정리, 현장 청소, 최종 점검',작업장소:'3F~4F 전체',작업기간_시작:'2025-06-30',작업기간_종료:'2025-07-11',투입인원:4,투입장비:'',보호구:'안전모, 안전화, 안전조끼',안전허가:['일반작업','고소작업']},
];
const SAMPLE_RISKS = [
  {id:'r1',workId:'w1',공정번호:'1.0-1',작업단계:'비계 자재 반입',유해위험요인:'중량물 낙하 및 협착',안전조치사항:'양중 작업 시 신호수 배치, 인양로프 점검',가능성_전:3,중대성_전:4,위험도_전:12,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r2',workId:'w1',공정번호:'1.0-2',작업단계:'비계 조립',유해위험요인:'고소 추락 (2m 이상)',안전조치사항:'안전대 착용 의무화, 안전난간 우선 설치, 작업발판 설치',가능성_전:4,중대성_전:5,위험도_전:20,가능성_후:1,중대성_후:3,위험도_후:3},
  {id:'r3',workId:'w1',공정번호:'1.0-3',작업단계:'고정볼트 체결',유해위험요인:'볼트/공구 낙하로 하부 작업자 피해',안전조치사항:'낙하물 방지망 설치, 공구 안전줄 사용',가능성_전:2,중대성_전:3,위험도_전:6,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r4',workId:'w2',공정번호:'2.0-1',작업단계:'용접 작업',유해위험요인:'용접 불티 비산에 의한 화재',안전조치사항:'방화포 설치, 소화기 비치, 화기감시자 배치',가능성_전:3,중대성_전:5,위험도_전:15,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r5',workId:'w2',공정번호:'2.0-2',작업단계:'산소절단',유해위험요인:'유해가스(용접흄) 흡입',안전조치사항:'국소배기장치 가동, 방독마스크 착용',가능성_전:3,중대성_전:3,위험도_전:9,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r6',workId:'w2',공정번호:'2.0-3',작업단계:'그라인더 작업',유해위험요인:'그라인더 디스크 파손 비산',안전조치사항:'보안경 착용, 방호덮개 부착 확인, 회전속도 점검',가능성_전:2,중대성_전:4,위험도_전:8,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r7',workId:'w2',공정번호:'2.0-4',작업단계:'고소 용접',유해위험요인:'고소작업 중 추락',안전조치사항:'안전대 체결, 작업발판 확인, 안전난간 설치',가능성_전:3,중대성_전:5,위험도_전:15,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r8',workId:'w3',공정번호:'3.0-1',작업단계:'배전반 결선',유해위험요인:'감전 (활선 접촉)',안전조치사항:'정전 확인(검전기), 접지, 절연장갑·절연화 착용, 잠금장치(LOTO)',가능성_전:3,중대성_전:5,위험도_전:15,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r9',workId:'w3',공정번호:'3.0-2',작업단계:'케이블 포설',유해위험요인:'케이블 드럼 전도',안전조치사항:'전도방지 받침대 사용, 2인 1조 작업',가능성_전:2,중대성_전:3,위험도_전:6,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r10',workId:'w4',공정번호:'4.0-1',작업단계:'밀폐공간 진입',유해위험요인:'산소결핍·유해가스 질식',안전조치사항:'사전 가스측정, 환기 후 진입, 감시인 배치, 공기호흡기 비치',가능성_전:3,중대성_전:5,위험도_전:15,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r11',workId:'w4',공정번호:'4.0-2',작업단계:'덕트 설치',유해위험요인:'고소작업 중 추락',안전조치사항:'안전대 착용, 작업발판 설치, 안전난간 확보',가능성_전:3,중대성_전:4,위험도_전:12,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r12',workId:'w5',공정번호:'5.0-1',작업단계:'비계 해체',유해위험요인:'해체 중 구조물 붕괴',안전조치사항:'해체순서 준수(상→하), 하부 출입금지, 안전대 착용',가능성_전:3,중대성_전:4,위험도_전:12,가능성_후:1,중대성_후:2,위험도_후:2},
  {id:'r13',workId:'w5',공정번호:'5.0-2',작업단계:'잔재물 정리',유해위험요인:'날카로운 자재에 의한 절상·찔림',안전조치사항:'가죽장갑 착용, 자재 분리수거, 정리정돈',가능성_전:2,중대성_전:2,위험도_전:4,가능성_후:1,중대성_후:1,위험도_후:1},
];

// 안전관리계획서 샘플 (전체 데이터)
function loadSamplePlan() {
  if (!confirm('안전관리계획서 샘플데이터를 입력합니다.\n기존 데이터가 있으면 덮어씁니다. 계속할까요?')) return;
  Store.saveProject(SAMPLE_PROJECT);
  Store.savePersons(SAMPLE_PERSONS);
  Store.saveWorks(SAMPLE_WORKS);
  Store.saveRisks(SAMPLE_RISKS);
  switchMode('plan');
  navigate('step1');
}

// 위험성평가 샘플 (공정+위험만, 프로젝트 기본정보 최소)
function loadSampleRisk() {
  if (!confirm('위험성평가 샘플데이터를 입력합니다.\n기존 데이터가 있으면 덮어씁니다. 계속할까요?')) return;
  Store.saveProject({
    공사명: SAMPLE_PROJECT.공사명,
    발주처: SAMPLE_PROJECT.발주처,
    도급업체: SAMPLE_PROJECT.도급업체,
    공사기간_시작: SAMPLE_PROJECT.공사기간_시작,
    공사기간_종료: SAMPLE_PROJECT.공사기간_종료,
  });
  Store.savePersons([]);
  Store.saveWorks(SAMPLE_WORKS);
  Store.saveRisks(SAMPLE_RISKS);
  switchMode('risk');
  navigate('step1');
}

// 샘플 지우기
function clearSampleData() {
  if (!confirm('모든 입력 데이터를 삭제합니다. 계속할까요?')) return;
  Store.clearAll();
  location.reload();
}

// ============================================================
// 초기화
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  try {
    await SIFDB.init();
    await SIFDB.loadJSON('sif', 'data/sif-db.json');
    await SIFDB.loadJSON('helper', 'data/helper-db.json');
    console.log('SIF DB loaded');
  } catch(e) {
    console.warn('SIF DB load failed:', e);
  }
  switchMode('plan');
});
