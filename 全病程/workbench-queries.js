(() => {
  const panel=document.querySelector('[data-query-panel]');
  if(!panel)return;
  const directory = window.clinicalParticipantDirectory.create();
  const rows=[
    {queryId:'query-001',variable:'VS.SYSBP（收缩压）',state:'open',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'生命体征',title:'新增变量测试',description:'不为空',solution:'-',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-11 18:05:35',answerer:'-',answered:'-',closer:'-',closed:'-',days:'5',violation:'-',version:'1.20'},
    {queryId:'query-002',variable:'VS.TEMP（体温）',state:'open',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'生命体征',title:'必填提醒3',description:'必填提醒3缺失，请确认！',solution:'-',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-11 18:05:35',answerer:'-',answered:'-',closer:'-',closed:'-',days:'5',violation:'-',version:'1.20'},
    {queryId:'query-003',variable:'LB.HB（血红蛋白）',state:'open',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'血常规',title:'HB',description:'HB缺失，请确认！',solution:'-',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-11 18:05:14',answerer:'-',answered:'-',closer:'-',closed:'-',days:'5',violation:'-',version:'1.20'},
    {queryId:'query-004',variable:'CM.CMTRT（用药名称）',state:'open',id:'S003',projectId:'CT-2026-001',visit:'第1周期第1天（C1D1）',formName:'用药记录',title:'系统必填质疑',description:'系统必填质疑缺失，请确认！',solution:'-',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-01 14:02:08',answerer:'-',answered:'-',closer:'-',closed:'-',days:'15',violation:'-',version:'1.19'},
    {state:'resolved',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'生命体征',title:'新增变量测试',description:'不为空',solution:'数据已修改 DATA CHANGE',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-11 18:05:35',answerer:'SYS',answered:'2026-12-11 18:06:02',closer:'SYS',closed:'2026-12-11 18:06:16',days:'5',violation:'-',version:'1.20'},
    {state:'resolved',id:'S015',projectId:'CT-2026-001',visit:'第1周期第1天（C1D1）',formName:'生命体征',title:'必填提醒3',description:'必填提醒3缺失，请确认！',solution:'已补充数据',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-11-25 18:26:24',answerer:'YHM',answered:'2026-11-26 09:15:11',closer:'SYS',closed:'2026-11-26 09:20:00',days:'21',violation:'-',version:'1.19'},
    {state:'resolved',id:'S003',projectId:'CT-2026-001',visit:'第1周期第1天（C1D1）',formName:'用药记录',title:'系统必填质疑',description:'系统必填质疑缺失，请确认！',solution:'已确认并修正',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-11-20 14:02:08',answerer:'LQY',answered:'2026-11-21 11:32:06',closer:'SYS',closed:'2026-11-21 11:40:16',days:'15',violation:'-',version:'1.19'}
  ].map(row => {
    const person = directory.participants.find(person => person.study === row.projectId && person.id === row.id);
    return { ...row, participant: person?.initials || person?.name, participantStatus: person?.status, trial: directory.projectCatalog[row.projectId] };
  });
  const storagePrefix = 'journey-v2-query-resolution:';
  function storedResolution(row) {
    try { return JSON.parse(localStorage.getItem(storagePrefix + row.queryId)); }
    catch { return null; }
  }
  function applyResolution(row, record) {
    const solution = record.solution === '无法解决 UNRESOLVABLE' ? '无法回复 UNRESOLVABLE' : record.solution;
    Object.assign(row, { state: 'resolved', solution, note: record.note || '-',
      answerer: record.operator, answered: record.at, closer: record.operator, closed: record.at });
  }
  for (const row of rows.filter(row => row.queryId)) {
    const record = storedResolution(row);
    if (record) applyResolution(row, record);
  }
  const labels=[['participant','参与者'],['id','参与者编号'],['trial','参与试验'],['visit','访视'],['formName','表'],['title','质疑标题'],['description','质疑描述'],['solution','回复措施'],['note','备注'],['issuer','质疑发出人'],['issued','质疑发出时间'],['answerer','回答人'],['answered','回答时间'],['closer','关闭人'],['closed','关闭时间'],['days','质疑发出时长（天）'],['violation','是否方案违背？'],['version','eCRF版本']];
  const head=panel.querySelector('[data-query-head]'),body=panel.querySelector('[data-query-body]'),tabs=[...panel.querySelectorAll('[data-query-tab]')],search=panel.querySelector('[data-query-search]'),from=panel.querySelector('[data-query-from]'),to=panel.querySelector('[data-query-to]');
  const filters = panel.querySelector('[data-query-filters]');
  const visitFilter = filters.querySelector('[data-query-visit]');
  for (const visit of new Set(rows.map(row => row.visit))) {
    visitFilter.add(new Option(visit, visit));
  }
  const historyDialog = panel.querySelector('[data-query-history-dialog]');
  const resolveDialog = panel.querySelector('[data-query-resolution]');
  const resolveForm = resolveDialog.querySelector('form');
  const saveError = resolveDialog.querySelector('[data-resolution-error]');
  let activeQuery;
  const clearSearch = filters.querySelector('[data-query-clear]');
  const paginate = window.createWorkbenchPagination(panel.querySelector('[data-query-pagination]'), panel.querySelector('.wb-query-table-wrap'), render);
  let state='open';
  const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dateOf=row=>row.issued.slice(0,10);
  function renderCell(row, key) {
    if (key === 'participant' && row.participant) {
      return window.workbenchParticipantNameLink(row.participant, row.id, row.trial, row.participantStatus, row.projectId);
    }
    return safe(row[key] || '-');
  }
  function render(){
    panel.querySelector('[data-query-open-count]').textContent=rows.filter(r=>r.state==='open').length;
    panel.querySelector('[data-query-resolved-count]').textContent=rows.filter(r=>r.state==='resolved').length;
    document.querySelector('[data-query-pending-count]').textContent=rows.filter(r=>r.state==='open').length;
    const cols=labels.filter(([key])=>state==='resolved'||!['solution','answerer','answered','closer','closed'].includes(key));
    head.innerHTML=`<tr>${cols.map(([key,label])=>`<th data-column="${key}">${label}</th>`).join('')}<th>操作</th></tr>`;
    const keyword = search.value.trim().toLowerCase();
    const filtered = rows.filter(row => row.state === state
      && (!keyword || [row.id, row.participant].some(value => value?.toLowerCase().includes(keyword)))
      && (!visitFilter.value || row.visit === visitFilter.value)
      && (!from.value || dateOf(row) >= from.value)
      && (!to.value || dateOf(row) <= to.value));
    const page = paginate(filtered, JSON.stringify([state, keyword, visitFilter.value, from.value, to.value]));
    clearSearch.hidden = !search.value;
    body.innerHTML=page.length?page.map(r=>`<tr>${cols.map(([key])=>`<td>${renderCell(r, key)}</td>`).join('')}<td><button type="button" class="wb-query-action" ${state === 'resolved' ? `data-query-history="${rows.indexOf(r)}"` : `data-query-resolve="${r.queryId}"`}>${state==='open'?'回复质疑':'操作记录'}</button></td></tr>`).join(''):`<tr><td class="wb-query-empty" colspan="${cols.length+1}">暂无匹配的${state==='open'?'待回复':'已回复'}质疑</td></tr>`;
  }
  function historyEvent(status, title, fields) {
    const details = fields.map(([label, value]) => `<dt>${label}</dt><dd>${safe(value || '-')}</dd>`).join('');
    return `<section class="wb-query-event"><span class="wb-query-event-status" data-status="${status}">${status}</span>
      <div><h3>${title}</h3><dl>${details}</dl></div></section>`;
  }
  function openResolution(row) {
    activeQuery = row;
    resolveForm.reset();
    saveError.hidden = true;
    const params = new URLSearchParams({ project: row.projectId, id: row.id, name: row.participant,
      status: row.participantStatus, from: 'workbench', tab: 'data-entry', visitName: row.visit, crfName: row.formName });
    const facts = [['参与者编号', row.id], ['访视', row.visit], ['质疑来自', row.issuer + ' · ' + row.issued],
      ['Query相关变量', row.variable], ['质疑描述', row.description]];
    resolveDialog.querySelector('dl').innerHTML = facts.map(([label, value]) =>
      `<div><dt>${label}</dt><dd>${safe(value)}</dd></div>`).join('') +
      `<div><dt>源数据</dt><dd><a href="participant.html?${safe(params.toString())}" target="_blank" rel="noopener">${safe(row.formName)}</a></dd></div>`;
    window.showQuietDialog(resolveDialog);
  }
  resolveDialog.addEventListener('click', event => {
    if (event.target.closest('[data-dismiss]')) resolveDialog.close();
  });
  resolveForm.addEventListener('submit', event => {
    event.preventDefault();
    const row = activeQuery;
    if (!row) return;
    const record = storedResolution(row) || {
      solution: resolveForm.elements.solution.value, note: resolveForm.elements.note.value.trim(),
      operator: '研究护士', at: new Date().toLocaleString('sv-SE')
    };
    try { localStorage.setItem(storagePrefix + row.queryId, JSON.stringify(record)); }
    catch {
      saveError.textContent = '未能保存本次处理，请重试。';
      saveError.hidden = false;
      return;
    }
    applyResolution(row, record);
    resolveDialog.close();
    render();
  });
  window.addEventListener('storage', event => {
    const row = rows.find(row => row.queryId && storagePrefix + row.queryId === event.key);
    const record = row && storedResolution(row);
    if (!record) return;
    applyResolution(row, record);
    if (resolveDialog.open && activeQuery === row) resolveDialog.close();
    render();
  });
  body.addEventListener('click', event => {
    const resolve = event.target.closest('[data-query-resolve]');
    if (resolve) {
      const row = rows.find(row => row.queryId === resolve.dataset.queryResolve && row.state === 'open');
      if (row) openResolution(row);
      return;
    }
    const button = event.target.closest('[data-query-history]');
    if (!button) return;
    const row = rows[Number(button.dataset.queryHistory)];
    historyDialog.querySelector('[data-query-events]').innerHTML =
      historyEvent('OPEN', '发起质疑', [
        ['操作人', row.issuer], ['操作时间', row.issued],
        ['质疑描述', row.description], ['质疑类型', row.queryType]
      ]) + historyEvent('CLOSE', '关闭质疑', [
        ['操作人', row.closer], ['操作时间', row.closed],
        ['回复措施', row.solution], ['备注', row.note]
      ]);
    historyDialog.showModal();
  });
  visitFilter.addEventListener('change', render);
  tabs.forEach(button=>button.addEventListener('click',()=>{state=button.dataset.queryTab;tabs.forEach(item=>item.setAttribute('aria-selected',String(item===button)));render();}));
  filters.addEventListener('submit', event => event.preventDefault());
  filters.querySelector('[data-query-reset]').addEventListener('click', () => {
    filters.reset();
    render();
  });
  clearSearch.addEventListener('click', () => {
    search.value = '';
    search.focus();
    render();
  });
  [search,from,to].forEach(input=>input.addEventListener('input',render));
  render();
})();
