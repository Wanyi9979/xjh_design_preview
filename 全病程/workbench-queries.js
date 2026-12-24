(() => {
  const panel=document.querySelector('[data-query-panel]');
  if(!panel)return;
  const source = window.clinicalQueryDialogs;
  const rows = source.getRows();
  const dialogs = source.create({fromWorkbench: true});
  function applyResolution(row, record) {
    Object.assign(row, source.resolvedQuery(row, record));
  }
  for (const row of rows.filter(row => row.queryId)) {
    const record = source.storedResolution(row);
    if (record) applyResolution(row, record);
  }
  const labels=[['participant','参与者'],['id','参与者编号'],['trial','参与试验'],['visit','访视'],['centerCode','中心编号'],['visitCode','访视编号'],['formName','表'],['title','质疑字段'],['description','质疑描述'],['solution','处理措施'],['note','备注'],['issuer','质疑发出人'],['issued','质疑发出时间'],['answerer','回答人'],['answered','回答时间'],['closer','关闭人'],['closed','关闭时间'],['days','质疑发出时长（天）'],['violation','是否方案违背？'],['version','eCRF版本']];
  const head=panel.querySelector('[data-query-head]'),body=panel.querySelector('[data-query-body]'),tabs=[...panel.querySelectorAll('[data-query-tab]')],search=panel.querySelector('[data-query-search]'),from=panel.querySelector('[data-query-from]'),to=panel.querySelector('[data-query-to]');
  const filters = panel.querySelector('[data-query-filters]');
  const visitFilter = filters.querySelector('[data-query-visit]');
  for (const visit of new Set(rows.map(row => row.visit))) {
    visitFilter.add(new Option(visit, visit));
  }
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
    body.innerHTML=page.length?page.map(r=>`<tr>${cols.map(([key])=>`<td>${renderCell(r, key)}</td>`).join('')}<td><button type="button" class="wb-query-action" ${state === 'resolved' ? `data-query-history="${rows.indexOf(r)}"` : `data-query-resolve="${r.queryId}"`}>${state==='open'?'处理质疑':'操作记录'}</button></td></tr>`).join(''):`<tr><td class="wb-query-empty" colspan="${cols.length+1}">暂无匹配的${state==='open'?'待处理':'已处理'}质疑</td></tr>`;
  }

  window.addEventListener('participant-query-resolution', event => {
    const row = rows.find(row => row.queryId && row.queryId === event.detail?.queryId);
    if (!row || !event.detail.record) return;
    applyResolution(row, event.detail.record);
    render();
  });
  window.addEventListener('storage', event => {
    const row = rows.find(row => row.queryId && source.storagePrefix + row.queryId === event.key);
    const record = row && source.storedResolution(row);
    if (!record) return;
    applyResolution(row, record);
    render();
  });
  body.addEventListener('click', event => {
    const resolve = event.target.closest('[data-query-resolve]');
    if (resolve) {
      const row = rows.find(row => row.queryId === resolve.dataset.queryResolve && row.state === 'open');
      if (row) dialogs.openResolution(row);
      return;
    }
    const button = event.target.closest('[data-query-history]');
    if (!button) return;
    dialogs.openHistory(rows[Number(button.dataset.queryHistory)]);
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
