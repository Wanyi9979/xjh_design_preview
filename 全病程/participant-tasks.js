// 具体访视优先使用稳定标识或源任务索引，避免把同名的多次访视混在一起。
window.participantTaskBelongsToVisit = (task, visit) => {
  if (task.protocolVersion && visit.protocolVersion && task.protocolVersion !== visit.protocolVersion) return false;
  if (task.ambiguousVisit) return false;
  if (task.visitId) return task.visitId === visit.id || Boolean(visit.aliasVisitIds?.includes(task.visitId));
  if (task.kind === 'follow') return false;
  if (task.kind === 'execute' && Number.isInteger(task.sourceIndex) && (visit.sourceTaskIndices || [visit.sourceTaskIndex]).includes(task.sourceIndex)) return true;
  return task.visit === visit.name && task.date === visit.plannedDate;
};
window.loadParticipantTasks = (project, participantId) => {
  const baseSource = window.clinicalTasks || {};
  const liveFollows = window.researchDemo?.followupTasks;
  const source = {...baseSource};
  if (liveFollows) source.follow = liveFollows.map(row => {
    const projectId = row.projectId || window.researchProjectId(row.trial || '');
    const original = (baseSource.follow || []).find(item => item.id === row.participantId && item.projectId === projectId && item.content === row.content && item.date === row.date);
    return {...original, id: row.participantId, projectId, content: row.content, cycle: row.visit || '', visitId: row.visitId || '', date: row.date, plannedAt: row.plannedAt || row.date,
      sourceKey: original?.sourceKey || row.id || `follow:${projectId}:${row.participantId}:${row.content}:${row.date}`,
      handled: row.scope === 'completed', state: row.scope === 'none' ? '无需处理' : '待处理', result: row.record || '',
      handledAt: row.operatedAt || row.completedAt || '', operator: row.operator || '', noProcessReason: row.noProcessReason || ''};
  });
  const date = value => String(value || '').replaceAll('/', '-').slice(0, 10);
  const storageKey = `journey-v2-participant-tasks-v3:${project}:${participantId}`;
  const read = key => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } };
  const belongs = row => row.id === participantId && (row.projectId || 'CT-2026-001') === project && !row.removed;
  const ignored = row => ['无需处理', '已终止', '已作废', '无需执行'].includes(row.state) || /无需跟踪/.test(row.result || '');
  let tasks = ['draft', 'execute', 'follow'].flatMap(kind => (source[kind] || []).flatMap((row, index) => {
    if (!belongs(row)) return [];
    return [{ key: row.sourceKey || `${kind}-${index}`, kind, sourceIndex: index, visitId: row.visitId || '', protocolVersion: row.protocolVersion || window.visitProtocols.bind(project, participantId), name: row.content || (kind === 'follow' ? '参与者跟进' : '访视任务'), visit: row.cycle || '',
      date: date(kind === 'follow' ? row.followDate || row.date || row.sent : row.plannedAt || row.planDate || row.date), window: row.window || '—',
      baselineDate:row.baselineDate||'',cycle:row.cycle||'',windowRule:row.windowRule||'',allowOverdue:row.allowOverdue,autoMapCrf:row.autoMapCrf,
      plannedAt: row.plannedAt || row.planDate || row.date || '', relativeDay: row.relativeDay || '', sequence: row.sequence || '',
      method: row.method || (/上传|文件|报告/.test(row.content) ? '上传文件' : '表单填写'),
      executionType: row.executionType || (/上传|文件|报告/.test(row.content) ? 'upload' : 'form'), formName: row.formName || row.content || '任务表单',
      canCaseExecute: row.canCaseExecute !== false, fillMode: row.fillMode || (row.canCaseExecute === false ? '仅患者填写' : '个案可填'),
      config: row.config || null, packageId: row.packageId || '', result: row.result || '', uploads:row.uploads||[],formAnswers:row.formAnswers||[],executionNote:row.executionNote||'', noProcessReason: row.noProcessReason || row.skipReason || '',
      operator: row.operator || '', completedAt: row.completedAt || row.executedAt || '',
      state: ignored(row) ? 'none' : kind === 'draft' ? row.state === '已发放' || row.issued ? 'issued' : 'draft' : kind === 'follow' ? row.handled ? 'done' : 'pending' : ['已执行', '已完成'].includes(row.state) ? 'done' : 'pending',
      children: kind === 'draft' ? String(row.content || '访视执行任务').split(/[、，]/).map(name => name.trim()).filter(Boolean) : [],
      parentKey: row.parentKey || '', overdue: Boolean(row.overdue), note: row.note || row.result || '',
      processedAt: row.executedAt || row.handledAt || row.terminatedAt || '' }];
  }));
  let created=[];try{created=JSON.parse(localStorage.getItem(`journey-v2-created-visit-tasks:${project}:${participantId}`))||[];}catch{}
  const createdByKey=new Map(created.filter(row=>row?.creation).map(row=>[row.key,row]));
  tasks=tasks.map(task=>{const saved=createdByKey.get(task.key);return saved?{...saved,...task,creation:true,local:true,collectionDefinition:saved.collectionDefinition,scheduleVisit:saved.scheduleVisit,config:saved.config,parentKey:saved.parentKey}:task;});
  tasks.push(...created.filter(row=>row?.creation&&!tasks.some(task=>task.key===row.key)));
  const saved = read(storageKey);
  if (Array.isArray(saved)) {
    const savedByKey = new Map(saved.filter(row => row && typeof row.key === 'string').map(row => [row.key, row]));
    tasks = tasks.map(row => savedByKey.has(row.key) ? { ...row, ...savedByKey.get(row.key) } : row);
    tasks.push(...saved.filter(row => row && row.local && !tasks.some(task=>task.key===row.key) && ['draft', 'execute', 'follow'].includes(row.kind)));
  }
  // 已终止访视是持久约束；新页面和其他入口也不能再次发放或执行其任务。
  const visitStore = window.clinicalVisitStore;
  const knownVisits = (visitStore?.calendar()?.visits || visitStore?.fromTasks(source, [{ id: 'CT-2026-001' }]).visits || [])
    .filter(visit => visit.projectId === project && visit.participantId === participantId);
  // 先绑定访视身份，再修改发放日期；计划变动后仍属于原访视。
  tasks.filter(task => task.kind !== 'follow' && !task.visitId && !task.local).forEach(task => {
    const original = source[task.kind]?.[task.sourceIndex];
    const originalDate = date(original?.plannedAt || original?.planDate || original?.date || task.date);
    const indexed = task.kind === 'execute' ? knownVisits.filter(visit => (visit.sourceTaskIndices || [visit.sourceTaskIndex]).includes(task.sourceIndex)) : [];
    const candidates = indexed.length ? indexed : knownVisits.filter(visit => task.visit === visit.name && originalDate === visit.plannedDate);
    if (candidates.length === 1) task.visitId = candidates[0].id;
    task.ambiguousVisit = candidates.length > 1;
  });
  tasks.filter(task => task.local && task.parentKey && !task.visitId).forEach(task => { task.visitId = tasks.find(parent => parent.key === task.parentKey)?.visitId || ''; });
  const terminated = [...(visitStore?.terminatedVisits() || []), ...knownVisits]
    .filter(visit => visit.projectId === project && visit.participantId === participantId)
    .map(visit => visitStore.apply(visit)).filter(visit => visitStore.status(visit) === 'terminated');
  tasks.forEach(task => {
    const visit = terminated.find(visit => window.participantTaskBelongsToVisit(task, visit));
    if (!visit || !['draft', 'pending'].includes(task.state)) return;
    task.state = 'none'; task.noProcessReason = visit.terminationReason || '访视已终止'; task.processedAt = visit.terminatedAt || ''; task.terminatedByVisit = true;
  });
  tasks.forEach(task => {
    task.protocolVersion ||= window.visitProtocols.bind(project, participantId);
    if(task.kind==='execute' && task.allowOverdue===undefined){
      const live=!task.local && window.researchDemo?.executionTasks[task.sourceIndex];
      task.allowOverdue=task.collectionDefinition?.allowOverdue ?? task.config?.overdue ?? (live && live.participantId===participantId ? live.allowOverdue : false);
    }
  });
  return tasks;
};
// 参与者详情和访视任务抽屉共用操作与会话状态。
window.createParticipantTasks = ({ container, participantId, participantName, params, onChange, visitScope = null, compact = false, kinds = null }) => {
  const source = window.clinicalTasks || {};
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const date = value => String(value || '').replaceAll('/', '-').slice(0, 10);
  const today = source.today || date(new Date().toLocaleDateString('sv-SE'));
  const project = params.get('project') || 'CT-2026-001';
  const storageKey = `journey-v2-participant-tasks-v3:${project}:${participantId}`;
  const viewKey = `${storageKey}:view${visitScope ? `:${visitScope.id}:${(kinds||[]).join('-')}` : kinds ? ':all:'+kinds.join('-') : ''}`;
  const listId = 'participant-task-list-' + crypto.randomUUID();
  const read = key => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* 页面内仍可处理。 */ } };
  const lifetime = new AbortController();
  let tasks = window.loadParticipantTasks(project, participantId);
  const inScope = task => (!kinds || kinds.includes(task.kind)) && (!visitScope || window.participantTaskBelongsToVisit(task, visitScope));
  const categories = [
    { key: 'draft', label: '待发放访视任务', scopes: [['draft', '待发放'], ['issued', '已发放'], ['none', '无需处理']] },
    { key: 'execute', label: '待处理访视任务', scopes: [['pending', '全部待处理'], ['today', '今日待处理'], ['overdue', '已逾期'], ['done', '已完成'], ['ended', '已结束'], ['none', '无需处理']] },
    { key: 'follow', label: '参与者跟进', scopes: [['pending', '待完成'], ['done', '已完成'], ['none', '无需处理']] }
  ].filter(item => (!kinds || kinds.includes(item.key)) && (!visitScope || item.key !== 'follow' || kinds?.includes('follow')));
  if (compact) categories.forEach(item => { item.label = {draft:'任务发放',execute:'任务处理',follow:'跟进任务'}[item.key]; item.scopes.unshift(['all','全部状态']); });
  const previous = read(viewKey);
  let category = categories.some(item => item.key === previous?.category) ? previous.category : categories[0].key;
  let scope = categories.find(item => item.key === category).scopes.some(([key]) => key === previous?.scope) ? previous.scope : categories.find(item => item.key === category).scopes[0][0];
  let visit = '', query = '', activeTask = null, opener = null, drawerMode = '', schedule = null, returnTask = null;
  let selectedVisit = null;
  let page = 1, pageSize = 5, pageSignature = '';
  const visitMatches = task => selectedVisit ? window.participantTaskBelongsToVisit(task, selectedVisit) : !visit || (task.visit || '__none__') === visit;
  function rememberVisit() {
    if (visitScope) return;
    const url = new URL(location.href);
    if (selectedVisit) url.searchParams.set('visitId', selectedVisit.id);
    else url.searchParams.delete('visitId');
    history.replaceState(null, '', url);
  }
  const isEnded = task => task.kind === 'execute' && task.state === 'pending' && Boolean(window.workbenchTaskPolicy?.ended({...task, scope:'pending', plannedAt:task.plannedAt||task.date, allowOverdue:task.allowOverdue ?? task.collectionDefinition?.allowOverdue ?? task.config?.overdue}));
  const isOverdue = task => task.kind === 'execute' && task.state === 'pending' && !isEnded(task) && (task.overdue || Boolean(task.date && task.date < today));
  const matches = (task, key) => key === 'all' ? true : key === 'ended' ? isEnded(task) : isEnded(task) ? false : key === 'today' ? task.state === 'pending' && !isOverdue(task) && task.date === today : key === 'overdue' ? isOverdue(task) : task.state === key;
  const stateLabel = task => isEnded(task) ? '已结束' : task.state === 'none' ? '无需处理' : task.state === 'done' ? '已完成' : task.kind === 'draft' ? task.state === 'issued' ? issuedState(task) : '待发放' : task.kind === 'follow' ? '待完成' : isOverdue(task) ? '已逾期' : task.date > today ? '未开始' : '待处理';
  const actionable = task => !isEnded(task) && (task.kind === 'draft' ? task.state === 'draft' : task.state === 'pending');
  function issuedState(task){
    const children=packageChildren(task);
    if(children.length&&children.every(child=>child.state==='done'))return '已完成';
    if(children.some(child=>child.state==='done'))return '部分完成';
    if(children.length&&children.every(child=>child.state==='none'))return '无需处理';
    return '未处理';
  }
  const stateMarkup = task => {
    const label=stateLabel(task);
    const tone=label==='已完成'?'is-completed':['无需处理','已结束'].includes(label)?'is-none':isOverdue(task)?'is-overdue':task.state==='pending'&&task.date>today?'is-future':'';
    return `<span class="participant-task-state wb1-execution-status ${tone}">${label}</span>`;
  };
  const remember = () => write(viewKey, { category, scope });
  container.innerHTML = `<div class="participant-task-categories" role="tablist" aria-label="任务分类"></div>
    <div class="participant-task-controls">
    <div class="participant-task-scopes" role="tablist" aria-label="分类内任务状态"></div>
    <div class="participant-detail-toolbar participant-task-filters">
      <select data-task-visit aria-label="所属访视"></select>
      <input type="search" data-task-search aria-label="搜索任务" placeholder="搜索任务名称或跟进内容">
      <button type="button" data-task-reset>重置</button>
      <button type="button" data-task-add hidden>新增跟进任务</button>
    </div></div>
    <div class="participant-task-notice" role="status" hidden></div>
    <div class="participant-detail-table-wrap"><table class="participant-detail-table participant-task-table"><colgroup><col style="width:29%"><col style="width:21%"><col style="width:25%"><col style="width:11%"><col style="width:14%"></colgroup><thead></thead><tbody></tbody></table></div>`;
  const pagination = document.createElement('nav');
  pagination.className = 'directory-pagination participant-task-pagination';
  pagination.setAttribute('aria-label','任务列表分页');
  container.append(pagination);
  pagination.addEventListener('click', event => { const button = event.target.closest('[data-task-page]'); if (!button || button.disabled) return; page = Number(button.dataset.taskPage); render(); container.querySelector('.participant-detail-table-wrap').scrollTop = 0; });
  pagination.addEventListener('change', event => { if (visitScope || !event.target.matches('[data-task-page-size]')) return; pageSize = Number(event.target.value); page = 1; render(); });
  container.classList.toggle('profile-compact-tasks', compact);
  if (compact) {
    container.querySelector('.participant-task-controls').prepend(container.querySelector('.participant-task-categories'));
    const status = document.createElement('select');
    status.dataset.taskStatus = '';
    status.setAttribute('aria-label', '任务状态');
    container.querySelector('.participant-task-filters').prepend(status);
    status.addEventListener('change', event => { scope = event.target.value; remember(); render(); });
    container.querySelector('.participant-task-scopes').hidden = true;
    container.querySelector('.participant-task-categories').hidden = categories.length === 1;
  }
  container.querySelector('[data-task-visit]').hidden = Boolean(visitScope);
  if (visitScope) container.querySelector('[data-task-search]').placeholder = '搜索任务名称';
  const createButton=document.createElement('button');createButton.type='button';createButton.dataset.taskCreate='';createButton.textContent='＋ 新增访视任务';
  container.querySelector('.participant-task-controls').append(createButton);
  createButton.addEventListener('click',()=>window.openParticipantTaskCreator({project,participantId,participantName,defaultVisit:visitScope||selectedVisit,onSave:(definition,visits,{issueImmediately=false}={})=>{
    const additions=window.clinicalNewVisitTasks.packages(definition,visits,{participantId,participantName});
    const executions=issueImmediately?additions.flatMap(task=>{task.packageId=`PKG-${participantId}-${task.key}`;const rows=window.clinicalNewVisitTasks.executions(task);task.state='issued';task.processedAt=stamp();return rows;}):[];
    tasks.push(...additions,...executions);category='draft';scope=issueImmediately?'issued':'all';query='';container.querySelector('[data-task-search]').value='';
    if(!visitScope){selectedVisit=null;visit='';rememberVisit();}remember();persist(issueImmediately?`已直接发放 ${additions.length} 条访视任务，生成 ${executions.length} 条执行任务。`:`已新增 ${additions.length} 条访视任务，待发放。`);
  }}));
  container.querySelector('.participant-task-controls').append(container.querySelector('[data-task-add]'));
  const drawer = document.createElement('dialog');
  drawer.className = 'participant-task-drawer';
  drawer.setAttribute('aria-labelledby', 'participant-task-drawer-title');
  document.body.append(drawer);
  const menu = document.createElement('div');
  menu.className = 'participant-task-action-menu'; menu.hidden = true;
  menu.setAttribute('role', 'menu'); document.body.append(menu);
  let menuOpener = null;
  function closeMenu() {
    menu.hidden = true;
    menuOpener?.setAttribute('aria-expanded', 'false');
  }
  function positionMenu() {
    if (menu.hidden || !menuOpener?.isConnected) return;
    const rect = menuOpener.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) { closeMenu(); return; }
    menu.style.left = `${Math.max(8, Math.min(rect.right - menu.offsetWidth, innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${Math.max(8, rect.bottom + menu.offsetHeight + 8 < innerHeight ? rect.bottom + 4 : rect.top - menu.offsetHeight - 4)}px`;
  }
  const actionButton = (task, action, label) => `<button class="participant-detail-action" type="button" data-task-action="${action}" data-task-key="${esc(task.key)}">${label}</button>`;
  function taskActionEntries(task) {
    let entries;
    if(task.kind==='draft')entries=task.state==='draft'?[['issue','发放'],['ignore','无需处理'],['contact','联系参与者']]:[['view','查看任务'],...(task.state==='issued'&&!packageChildren(task).some(child=>child.state==='done')&&(!packageChildren(task).length||packageChildren(task).some(child=>child.state==='pending'))?[['adjust','调整日期']]:[]),['contact','联系参与者']];
    else if(task.kind==='execute')entries=task.state==='done'?[['view','查看任务'],['result','查看执行结果'],['contact','联系参与者']]:(task.state==='none'||isEnded(task))?[['view','查看任务'],['contact','联系参与者']]:[...(task.canCaseExecute!==false?[['execute','去处理']]:[]),['ignore','无需处理'],['adjust','调整日期'],['contact','联系参与者']];
    else entries=task.state==='pending'?[['complete','标记已完成'],['ignore','无需处理'],['contact','联系参与者']]:[['follow-record','操作记录']];
    return entries;
  }
  function actionsMarkup(task) {
    const entries=taskActionEntries(task);
    return entries.slice(0,entries.length<=3?3:2).map(([action,label])=>actionButton(task,action,label)).join('')+(entries.length>3?`<button class="participant-detail-action" type="button" data-task-more="${esc(task.key)}" aria-label="更多操作" title="更多操作" aria-haspopup="menu" aria-expanded="false"><span aria-hidden="true">⋯</span></button>`:'');
  }
  function render() {
    closeMenu();
    const scopedTasks = tasks.filter(task => inScope(task) && visitMatches(task));
    const config = categories.find(item => item.key === category);
    container.querySelector('.participant-task-categories').innerHTML = categories.map(item => `<button type="button" role="tab" aria-controls="${listId}" data-task-category="${item.key}" aria-selected="${category === item.key}">${item.label}<span>${scopedTasks.filter(task => task.kind === item.key && (compact || actionable(task))).length}</span></button>`).join('');
    container.querySelector('.participant-task-scopes').innerHTML = config.scopes.map(([key, label]) => `<button type="button" role="tab" data-task-scope="${key}" aria-controls="${listId}" aria-selected="${scope === key}">${label}<span>${scopedTasks.filter(task => task.kind === category && matches(task, key)).length}</span></button>`).join('');
    const statusSelect = container.querySelector('[data-task-status]');
    if (statusSelect) {
      statusSelect.innerHTML = config.scopes.map(([key,label]) => `<option value="${key}">${label}</option>`).join('');
      statusSelect.value = scope;
    }
    const visits = [...new Set(tasks.filter(task => task.kind === category).map(task => task.visit))];
    const select = container.querySelector('[data-task-visit]');
    select.innerHTML = '<option value="">全部访视</option>' + visits.map(value => `<option value="${esc(value || '__none__')}">${esc(value || '无关联访视')}</option>`).join('');
    if (selectedVisit) select.insertAdjacentHTML('beforeend', `<option value="${esc(visit)}">${esc(selectedVisit.name)} · ${esc(selectedVisit.plannedDate)}</option>`);
    select.value = visit;
    select.title = selectedVisit ? `${selectedVisit.name} · ${selectedVisit.plannedDate}` : select.selectedOptions[0]?.textContent || '';
    const filteredRows = scopedTasks.filter(task => task.kind === category && matches(task, scope) && (!query || task.name.toLowerCase().includes(query))).sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
    const signature = JSON.stringify([category,scope,visit,query,selectedVisit?.id]);
    if (signature !== pageSignature) { page = 1; pageSignature = signature; }
    const pages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    page = Math.min(page, pages);
    const rows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
    pagination.innerHTML = `<span class="directory-page-total" aria-live="polite">共 ${filteredRows.length} 条</span>${visitScope ? '<span class="profile-fixed-page-size">5 条/页</span>' : `<select data-task-page-size aria-label="任务每页条数">${[5,10,20,50].map(size=>`<option value="${size}" ${size===pageSize?'selected':''}>${size} 条/页</option>`).join('')}</select>`}<div class="directory-page-buttons"><button type="button" data-task-page="${page-1}" aria-label="任务上一页" ${page===1?'disabled':''}>‹</button>${Array.from({length:pages},(_,i)=>`<button type="button" data-task-page="${i+1}" ${i+1===page?'aria-current="page"':''}>${i+1}</button>`).join('')}<button type="button" data-task-page="${page+1}" aria-label="任务下一页" ${page===pages?'disabled':''}>›</button></div>`;
    const table = container.querySelector('table');
    table.id = listId;
    table.setAttribute('aria-label', `${config.label} · ${config.scopes.find(([key]) => key === scope)[1]}`);
    const headings = category === 'draft' ? ['任务名称', '访视', '计划日期 / 访视窗口', '状态', '操作'] : category === 'execute' ? ['任务名称', '访视', '执行节点', '计划时间 / 执行窗口', '状态', '操作'] : ['跟进内容', '关联访视', '计划跟进时间', '状态', '操作'];
    const widths = category === 'execute' ? [22, 15, 10, 22, 9, 22] : category === 'draft' ? [25, 20, 25, 10, 20] : [29, 21, 25, 11, 14];
    table.querySelector('colgroup').innerHTML = widths.map(width => `<col style="width:${width}%">`).join('');
    table.querySelector('thead').innerHTML = '<tr>' + headings.map(label => `<th>${label}</th>`).join('') + '</tr>';
    table.querySelector('tbody').innerHTML = rows.map(task => `<tr data-task-row="${esc(task.key)}"><td>${esc(task.name)}</td><td>${esc(task.visit || '—')}</td>${category === 'execute' ? `<td>${esc(task.relativeDay || '—')}${task.sequence ? `<small>${esc(task.sequence)}</small>` : ''}</td>` : ''}<td>${esc((category === 'draft' ? task.date : task.plannedAt || task.date || '—').replace('T',' '))}${category === 'follow' ? '' : `<small>${esc(task.window)}</small>`}</td><td>${stateMarkup(task)}</td><td><div class="participant-task-row-actions">${actionsMarkup(task)}</div></td></tr>`).join('') || `<tr><td class="participant-detail-empty" colspan="${headings.length}"><div class="profile-list-empty"><img src="shared-assets/empty-list.png" width="174" height="133" alt=""><span>暂无匹配任务</span></div></td></tr>`;
    if (visitScope) {
      table.querySelector('colgroup').children[1]?.remove();
      table.querySelector('thead tr').children[1]?.remove();
      table.querySelectorAll('tbody tr[data-task-row]').forEach(row => row.children[1].remove());
      const empty = table.querySelector('.participant-detail-empty');
      if (empty) empty.colSpan = headings.length - 1;
    }
    createButton.hidden = !['draft','execute'].includes(category);
    container.querySelector('[data-task-add]').hidden = category !== 'follow';
    onChange?.();
  }
  function select(nextCategory, nextScope) {
    closeMenu();
    category = nextCategory;
    scope = nextScope || categories.find(item => item.key === category).scopes[0][0];
    query = '';
    container.querySelector('[data-task-search]').value = '';
    container.querySelector('.participant-task-notice').hidden = true;
    remember(); render();
  }
  function filterVisit(record) {
    selectedVisit = record;
    visit = record ? `visit:${record.id}` : '';
    query = '';
    container.querySelector('[data-task-search]').value = '';
    const matching = tasks.filter(task => inScope(task) && visitMatches(task));
    const first = matching.find(task => task.kind === 'execute' && task.state === 'pending') || matching.find(task => task.state === 'draft') || matching[0];
    if (first) { category = first.kind; scope = first.state; }
    rememberVisit(); remember(); render();
  }
  const stamp = () => new Date().toLocaleString('sv-SE');
  function persist(message, showGenerated = false) {
    const latest = read(storageKey);
    // 访视抽屉只写回自己的任务，保留同一参与者其他访视的修改。
    if (visitScope && Array.isArray(latest)) {
      const own = new Map(tasks.filter(inScope).map(task => [task.key, task]));
      tasks = latest.map(task => own.has(task.key) ? own.get(task.key) : task);
      own.forEach(task => { if (!tasks.some(item => item.key === task.key)) tasks.push(task); });
    }
    window.saveResearchTasks?.(project, participantId, tasks);
    write(storageKey, tasks);
    localStorage.setItem(`journey-v2-created-visit-tasks:${project}:${participantId}`,JSON.stringify(tasks.filter(task=>task.creation)));
    render();
    notify(message, showGenerated ? activeTask : null);
  }
  function notify(message, issuedTask = null) {
    const notice = container.querySelector('.participant-task-notice');
    notice.hidden = false;
    notice.replaceChildren(document.createTextNode(message));
    if (issuedTask?.kind === 'draft' && issuedTask.state === 'issued') {
      const issuedVisit = issuedTask.visit;
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'participant-detail-action'; button.textContent = '查看已生成任务';
      button.addEventListener('click', () => { select('execute', 'pending'); if (!selectedVisit) visit = issuedVisit || '__none__'; render(); });
      notice.append(button);
    }
  }
  function close() { drawer.close(); (opener?.isConnected ? opener : container.querySelector('[data-task-scope][aria-selected="true"]'))?.focus({ preventScroll: true }); }
  const field = (label, value) => `<div class="participant-task-field"><span>${label}</span><div>${esc(value || '—')}</div></div>`;
  function shiftDate(value, days) {
    const valueDate = new Date(`${value}T12:00:00`);
    if (!Number.isFinite(valueDate.getTime())) return '—';
    valueDate.setDate(valueDate.getDate() + days);
    return `${valueDate.getFullYear()}-${String(valueDate.getMonth() + 1).padStart(2, '0')}-${String(valueDate.getDate()).padStart(2, '0')}`;
  }
  function scheduleFor(task) {
    const config = task.config || {};
    const rule = String(config.windowRule || task.window).match(/提前(\d+)天\s*\/\s*延后(\d+)天/);
    const dates = String(task.window).match(/\d{4}[-/]\d{2}[-/]\d{2}/g);
    const distance = (a, b) => Math.round((new Date(`${date(a)}T12:00:00`) - new Date(`${date(b)}T12:00:00`)) / 86400000);
    return { date: config.date || task.date || today, times: [...(config.times?.length ? config.times : [String(task.plannedAt || '').match(/\d{2}:\d{2}/)?.[0] || '09:00'])],
      before: config.before ?? (rule ? Number(rule[1]) : dates ? Math.max(0, distance(task.date, dates[0])) : 0),
      after: config.after ?? (rule ? Number(rule[2]) : dates ? Math.max(0, distance(dates.at(-1), task.date)) : 0) };
  }
  const scheduleWindow = (value, time = '') => `${shiftDate(value.date, -value.before)}${time ? ` ${time}` : ''} ～ ${shiftDate(value.date, value.after)}${time ? ` ${time}` : ''}`;
  const packageChildren = task => {
    const direct=tasks.filter(item=>item.kind==='execute'&&item.parentKey===task.key);
    if(direct.length)return direct;
    if(task.packageId){const children=tasks.filter(item=>item.kind==='execute'&&item.packageId===task.packageId);if(children.length)return children;}
    const row=Object.values(window.researchDemo?.taskSets||{}).flat().find(row=>row[0]===participantId&&window.researchProjectId(row[8])===project&&row[1]===task.name&&row[2]===task.visit);
    const children=row?window.workbenchTaskPolicy?.issuedExecutions(row)||[]:[];
    const indices=new Set(children.map(child=>window.researchDemo.executionTasks.indexOf(child)));
    return tasks.filter(item=>item.kind==='execute'&&indices.has(item.sourceIndex));
  };
  function plannedRows(task) {
    const existing=packageChildren(task);
    if(drawerMode!=='issue'&&existing.length)return existing;
    if(task.creation){
      const definition={...task.collectionDefinition,anchorDate:schedule.date};
      return window.clinicalNewVisitTasks.executions({...task,collectionDefinition:definition}).map(row=>({...row,state:task.state==='none'?'none':'draft',status:task.state==='none'?'无需处理':'待发放'}));
    }
    const names=task.children?.length?task.children:[task.name];
    return schedule.times.flatMap((time,index)=>names.map(name=>({name,sequence:'第'+(index+1)+'次',date:schedule.date,plannedAt:schedule.date+(time?' '+time:''),window:scheduleWindow(schedule,time),state:task.state==='none'?'none':'draft',status:task.state==='none'?'无需处理':task.state==='issued'?'未处理':'待发放'})));
  }
  function packageMarkup(task) {
    const config=task.config||{},rule=task.collectionDefinition;
    const windowRule=rule?`提前${rule.windowBefore}${{days:'天',hours:'小时',minutes:'分钟'}[rule.windowUnit]}/延后${rule.windowAfter}${{days:'天',hours:'小时',minutes:'分钟'}[rule.windowUnit]}`:`提前${schedule.before}天/延后${schedule.after}天`;
    return window.clinicalTaskDetailsMarkup({...task,windowRule,config:{...config,times:schedule.times.map(time=>time||'当天任意时间')}},{executions:plannedRows(task),unified:true,editableBaseline:drawerMode==='issue',baselineDate:schedule.date,packageNone:task.state==='none',packageReason:task.noProcessReason||task.note||''});
  }
  function renderPreview() {
    const holder=document.createElement('div');holder.innerHTML=packageMarkup(activeTask);
    drawer.querySelector('[data-clinical-plan-rows]').innerHTML=holder.querySelector('[data-clinical-plan-rows]').innerHTML;
    drawer.querySelector('[data-clinical-plan-count]').textContent=holder.querySelector('[data-clinical-plan-count]').textContent;
  }
  let packageAdjustment=null;
  function applyAdjustedPlan(target,plan,reason) {
    const before={plannedAt:target.plannedAt||target.date,window:target.window};
    const source=window.researchDemo?.executionTasks.find(row=>row.participantId===participantId&&window.workbenchTaskPolicy.project(row)===project&&(row.canonicalKey===target.key||row.task===target.name&&row.plannedAt===before.plannedAt));
    target.plannedAt=plan.plannedAt;target.date=plan.plannedAt.slice(0,10);target.window=plan.window;target.overdue=false;
    (target.history||=[]).push({action:'调整日期',from:before.plannedAt,to:plan.plannedAt,reason,at:stamp()});
    (target.adjustmentHistory||=[]).push({before,after:plan,reason,at:stamp(),operator:'当前个案'});
    if(source)Object.assign(source,plan,{adjustmentHistory:target.adjustmentHistory});
  }
  function renderPackageAdjustment() {
    const input=drawer.querySelector('[name=packageBaselineDate]'),value=input.value;
    const days=value?window.workbenchTaskPolicy.dayDifference(packageAdjustment.date,value):0;
    const cell=plan=>`<td><strong>${esc(plan.plannedAt)}</strong><small>执行窗口 ${esc(plan.window)}</small></td>`;
    drawer.querySelector('[data-package-adjustment-rows]').innerHTML=packageAdjustment.rows.map((row,i)=>`<tr><th scope="row">${esc(row.sequence||'第'+(i+1)+'次')}</th>${cell(row)}${value?cell(window.workbenchTaskPolicy.shiftExecutionPlan(row,days)):'<td>—</td>'}</tr>`).join('');
  }
  function openExecutionAdjustment(task,trigger) {
    const rules=scheduleFor(task);
    const adapter={...task,projectId:project,participant:participantName,participantId,task:task.name,scope:task.state==='done'?'completed':task.state==='none'?'none':'today',plannedAt:task.plannedAt||task.date,windowRule:task.windowRule||`提前${rules.before}天/延后${rules.after}天`};
    trigger.focus({preventScroll:true});
    window.workbenchTaskDialogs.adjust(adapter,undefined,([updated],reason)=>{applyAdjustedPlan(task,{plannedAt:updated.plannedAt,window:updated.window},reason);persist('任务日期已调整。');});
  }
  function open(task, trigger, mode = task?.kind === 'follow' || !task ? 'follow' : 'view', backTask = null) {
    closeMenu(); activeTask = task; opener = trigger; drawerMode = mode; returnTask = backTask;
    const canHandle = task && actionable(task);
    let title = '查看任务', content = '', extra = '', submit = '';
    if (mode==='issue'||mode==='package'||mode==='view'&&task.kind==='draft') {
      schedule=scheduleFor(task);
      if(task.creation){schedule.date=task.collectionDefinition.anchorDate||task.scheduleVisit.actualDate||task.scheduleVisit.plannedDate;schedule.times=task.collectionDefinition.collectionTimes.map(t=>t.type==='fixed'?t.time:'');}
      title=mode==='issue'?'发放任务':'查看任务';
      content=packageMarkup(task);
      if(mode==='issue'){extra='<button type="button" data-drawer-save>保存暂不发放</button>';submit='确认发放';}
    } else if(mode==='adjust'){
      title='调整日期';schedule=scheduleFor(task);
      const children=packageChildren(task).filter(child=>child.state==='pending');
      packageAdjustment={date:schedule.date,rows:children.length?children:plannedRows(task)};
      content=`<section class="wb1-issue-card"><div class="wb1-date-anchor"><div><label for="participant-package-adjust-date">基准日期（访视日期）</label><span>以选择的日期为基准，自动计算任务执行时间</span></div><input id="participant-package-adjust-date" name="packageBaselineDate" type="date" required value="${esc(schedule.date)}"></div><div class="wb1-issue-adjustment"><label for="participant-package-adjust-reason">调整原因</label><textarea id="participant-package-adjust-reason" name="reason" required maxlength="200" rows="3" placeholder="请输入调整原因"></textarea></div></section><section class="wb1-issue-card"><div class="wb1-issue-section-head"><h3>调整预览</h3><em>共 ${packageAdjustment.rows.length} 个未执行任务</em></div><div class="wb1-issue-preview-wrap"><table class="wb1-adjustment-preview"><thead><tr><th scope="col">执行任务</th><th scope="col">调整前</th><th scope="col">调整后</th></tr></thead><tbody data-package-adjustment-rows></tbody></table></div></section>`;submit='确认调整';
    } else if (mode === 'ignore' || mode === 'record') {
      const readOnly = mode === 'record';
      title = readOnly ? '无需处理记录' : '无需处理';
      const reason = readOnly ? task.noProcessReason || task.note || '暂无原因记录。' : '';
      content = `${window.workbenchTaskDialogs.projectMarkup({projectId:project})}${field(task.kind==='follow'?'跟进内容':'任务名称', task.name)}${field('访视', task.visit)}<label>无需处理原因${readOnly ? '' : ' *'}<textarea name="reason" maxlength="500"${readOnly ? ' readonly' : ' required'} placeholder="请填写无需处理原因，最多500字符">${esc(reason)}</textarea></label><div class="participant-task-reason-count"><span data-reason-count>${reason.length}</span> / 500</div>${readOnly ? field('处理时间', task.processedAt) : ''}`;
      if (!readOnly) submit = '确认';
    } else if (mode === 'execute') {
      title = task.executionType === 'upload' ? '上传文件' : `填写${task.formName || '任务表单'}`;
      content = `<div class="participant-task-field"><span>任务名称</span><div>${window.clinicalTaskNameMarkup(task)}</div></div>${field('访视', task.visit)}${task.executionType === 'upload' ? '<label>上传文件 *<input name="file" type="file" multiple required aria-label="上传任务文件"></label><label>文件说明<textarea name="note" maxlength="500" placeholder="选填，说明文件内容"></textarea></label>' : '<label>是否出现相关症状 *<select name="symptom" required><option value="">请选择</option><option>是</option><option>否</option></select></label><label>严重程度 *<select name="severity" required><option value="">请选择</option><option>轻度</option><option>中度</option><option>重度</option></select></label><label>补充说明<textarea name="note" maxlength="500" placeholder="选填，补充本次执行情况"></textarea></label>'}`;
      submit = '提交任务';
    } else if (mode === 'result') {
      title = '查看执行结果';
      content = task.kind==='draft'?window.clinicalTaskResultsMarkup(packageChildren(task),task.noProcessReason):window.clinicalExecutionResultMarkup(task);
      extra = '<button type="button" data-drawer-view>返回任务详情</button>';
    } else if (mode === 'view') {
      content = window.clinicalTaskDetailsMarkup(task,{executions:[task],unified:true});
    } else {
      title = !task ? '新增跟进任务' : canHandle ? '标记已完成' : '操作记录';
      content = !task ? `<label>跟进内容<textarea name="content" required maxlength="1000" placeholder="请输入需要跟进的事项"></textarea></label><label>计划跟进日期<input name="date" type="date" required value="${today}"></label><label>关联访视<select name="visit"><option value="">不关联访视</option>${[...new Set(tasks.map(item => item.visit).filter(Boolean))].map(value => `<option>${esc(value)}</option>`).join('')}</select></label>` : `${window.workbenchTaskDialogs.projectMarkup({projectId:project})}${field('跟进内容', task.name)}${field('关联访视', task.visit)}${field('计划跟进时间', task.date)}${field('当前状态', stateLabel(task))}${canHandle ? `<label>跟进记录<textarea name="note" required maxlength="2000" placeholder="请输入跟进情况和处理结果">${esc(task.note)}</textarea></label>` : field('处理记录', task.noProcessReason || task.note)}${task.processedAt ? field('处理时间', task.processedAt) : ''}`;
      if (canHandle) extra = '<button type="button" data-drawer-ignore>无需处理</button>';
      if (canHandle || !task) submit = task ? '确认' : '保存跟进任务';
    }

    if (returnTask) extra += '<button type="button" data-drawer-back>返回执行任务</button>';
    const issueLayout = mode==='adjust'&&task.kind==='draft'||['issue', 'package'].includes(mode) || mode === 'view' && task.kind === 'draft';
    const centeredLayout = ['ignore', 'record', 'follow'].includes(mode);
    drawer.classList.toggle('is-unified-details',issueLayout||mode==='view'&&task?.kind==='execute');
    drawer.classList.toggle('is-package-adjustment',mode==='adjust');
    drawer.dataset.layout = centeredLayout ? 'centered' : issueLayout ? 'issue' : 'execution';
    drawer.classList.toggle('is-wide', issueLayout);
    drawer.classList.toggle('wb1-reason-modal', centeredLayout);
    drawer.innerHTML = `<form><header class="${centeredLayout ? 'wb1-reason-head' : issueLayout ? 'wb1-issue-head' : 'wb1-execution-head'}"><div><h2 id="participant-task-drawer-title">${esc(title)}</h2><p>${esc(participantName)}（${esc(participantId)}）${mode==='adjust'?` <em class="participant-adjust-status">${esc(document.getElementById('person-status')?.textContent||'')}</em>`:''}</p>${mode==='adjust'?`<p class="wb1-adjustment-task">${esc(task.name)} · ${esc(task.visit)}</p>`:''}</div><button type="button" data-drawer-close aria-label="关闭任务抽屉">×</button></header><div class="participant-task-drawer-body ${centeredLayout ? 'wb1-reason-body' : issueLayout ? 'wb1-issue-body' : 'wb1-execution-body'}">${content}<p class="participant-task-validation" role="alert" hidden></p></div><footer class="${centeredLayout ? 'wb1-reason-foot' : issueLayout ? 'wb1-issue-foot' : 'wb1-execution-foot'}"><button type="button" data-drawer-close>${submit ? '取消' : '关闭'}</button>${extra}${submit ? `<button class="primary" type="submit">${submit}</button>` : ''}</footer></form>`;

    if(mode==='adjust')renderPackageAdjustment();
    if (!drawer.open) window.showQuietDialog(drawer);
    drawer.querySelector('.participant-task-drawer-body').scrollTop = 0;
    window.focusDialogFrame(drawer);
  }
  function saveSchedule() {
    const form = drawer.querySelector('form');
    if (!form.reportValidity()) return false;
    if (visitScope) activeTask.visitId = visitScope.id;
    if(activeTask.creation){activeTask.collectionDefinition.anchorDate=schedule.date;activeTask.config={...activeTask.config,date:schedule.date};const first=window.clinicalNewVisitTasks.executions(activeTask)[0];if(first){activeTask.date=first.date;activeTask.window=first.window;}return true;}
    activeTask.config = { ...activeTask.config, ...schedule, times: [...schedule.times] };
    activeTask.date = schedule.date;
    activeTask.window = scheduleWindow(schedule);
    return true;
  }
  drawer.addEventListener('click', event => {
    if (event.target.closest('[data-drawer-close]')) close();
    if (event.target.closest('[data-drawer-ignore]')) open(activeTask, opener, 'ignore');
    if (event.target.closest('[data-drawer-save]') && drawerMode === 'issue' && activeTask?.state === 'draft' && saveSchedule()) { persist('执行计划已保存，任务暂未发放。'); close(); }
    if (event.target.closest('[data-drawer-result]')) open(activeTask, opener, 'result');
    if (event.target.closest('[data-drawer-view]')) open(activeTask, opener, 'view');
    if (event.target.closest('[data-drawer-back]')) open(returnTask, opener, 'view');
    if (event.target.closest('[data-drawer-package]')) open(tasks.find(item => item.key === activeTask.parentKey && item.kind === 'draft') || activeTask, opener, 'package', activeTask);
  });
  drawer.addEventListener('input', event => {
    if (event.target.name === 'reason') {
      event.target.setCustomValidity('');
      const counter=drawer.querySelector('[data-reason-count]');if(counter)counter.textContent = event.target.value.length;
    }
    if(drawerMode==='adjust'&&event.target.name==='packageBaselineDate'){renderPackageAdjustment();return;}
    if (drawerMode !== 'issue') return;
    if (event.target.name === 'baselineDate') { schedule.date = event.target.value; renderPreview(); }

  });
  drawer.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.target;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    if (drawerMode === 'follow' && !activeTask) {
      if (!String(data.get('content')).trim()) return;
      tasks.push({ key: `local-follow-${Date.now()}`, local: true, kind: 'follow', name: String(data.get('content')).trim(), date: data.get('date'), visit: data.get('visit'), state: 'pending', children: [], note: '', window: '—' });
      select('follow', 'pending'); persist('跟进任务已添加。'); close(); return;
    }
    if (!activeTask || !(actionable(activeTask)||drawerMode==='adjust'&&activeTask.kind==='draft'&&activeTask.state==='issued')) return;
    if(drawerMode==='adjust'){
      const reason=String(data.get('reason')||'').trim(),newDate=String(data.get('packageBaselineDate')||'');
      const days=window.workbenchTaskPolicy.dayDifference(packageAdjustment.date,newDate);
      if(!reason||!newDate||!Number.isFinite(days)||!days){const alert=drawer.querySelector('.participant-task-validation');alert.hidden=false;alert.textContent=!reason?'请填写调整原因':'请选择新的日期';return;}
      if(packageChildren(activeTask).some(child=>child.state==='done'))return;
      const actual=packageChildren(activeTask).filter(child=>child.state==='pending');
      if(actual.length)actual.forEach(target=>applyAdjustedPlan(target,window.workbenchTaskPolicy.shiftExecutionPlan(target,days),reason));
      else packageAdjustment.rows.forEach((row,i)=>{const plan=window.workbenchTaskPolicy.shiftExecutionPlan(row,days);tasks.push({...activeTask,...row,...plan,key:activeTask.key+':adjusted:'+i,local:true,kind:'execute',state:'pending',parentKey:activeTask.key,children:[],date:plan.plannedAt.slice(0,10)});});
      activeTask.config={...activeTask.config,date:newDate};activeTask.date=newDate;
      if(activeTask.creation)activeTask.collectionDefinition.anchorDate=newDate;
      const source=window.researchDemo?.taskSets.sent.find(row=>row[0]===participantId&&window.researchProjectId(row[8])===project&&row[1]===activeTask.name&&row[2]===activeTask.visit);
      if(source)(window.researchDemo.scheduleDrafts||={})[window.workbenchTaskPolicy.packageKey(source)]={date:newDate,times:[...schedule.times]};
      (activeTask.history||=[]).push({action:'调整日期',from:packageAdjustment.date,to:newDate,reason,at:stamp()});persist('任务日期已调整。');
    } else if (drawerMode === 'ignore') {
      const reason = String(data.get('reason') || '').trim();
      if (!reason) { const input = form.elements.reason; input.setCustomValidity('请填写无需处理原因'); input.reportValidity(); return; }
      activeTask.state = 'none'; activeTask.noProcessReason = reason; activeTask.processedAt = stamp();
      persist('任务已标记为无需处理。');
    } else if (drawerMode === 'issue' && activeTask.kind === 'draft' && activeTask.creation) {
      if(!saveSchedule())return;
      activeTask.packageId ||= `PKG-${participantId}-${activeTask.key}`;
      tasks.push(...window.clinicalNewVisitTasks.executions(activeTask));activeTask.state='issued';activeTask.processedAt=stamp();
      persist(`已发放，生成 ${packageChildren(activeTask).length} 条子执行任务。`,true);
    } else if (drawerMode === 'issue' && activeTask.kind === 'draft') {
      if (!saveSchedule()) return;
      activeTask.packageId ||= `PKG-${participantId}-${activeTask.key}`;
      schedule.times.forEach((time, timeIndex) => activeTask.children.forEach((name, childIndex) => tasks.push({ key: `local-${activeTask.key}-${timeIndex}-${childIndex}`, local: true, kind: 'execute', name,
        visit: activeTask.visit, visitId: visitScope?.id || activeTask.visitId || '', date: schedule.date, plannedAt: `${schedule.date} ${time}`, window: scheduleWindow(schedule, time), state: 'pending',
        relativeDay: '访视当日', sequence: `第${timeIndex + 1}次`, parentKey: activeTask.key, packageId: activeTask.packageId,
        method: activeTask.method, executionType: activeTask.executionType, formName: name, canCaseExecute: activeTask.canCaseExecute, fillMode: activeTask.fillMode,
        config: { ...activeTask.config }, children: [], note: '', result: '' })));
      activeTask.state = 'issued'; activeTask.processedAt = stamp();
      persist(`已发放，生成 ${packageChildren(activeTask).length} 条子执行任务。`, true);
    } else if (drawerMode === 'execute' && activeTask.kind === 'execute' && activeTask.canCaseExecute !== false) {
      const submittedTask=activeTask,submit=form.querySelector('[type=submit]');submit.disabled=true;
      try{const payload=await window.captureClinicalExecution(form);if(activeTask!==submittedTask||!drawer.open)return;Object.assign(submittedTask,payload);}
      catch(error){const alert=drawer.querySelector('.participant-task-validation');alert.hidden=false;alert.textContent=error.message;return;}finally{submit.disabled=false;}
      const note = String(data.get('note') || '').trim();
      const file = data.get('file');
      activeTask.result = activeTask.executionType === 'upload' ? `已上传文件：${file.name}${note ? `；${note}` : ''}` : `是否出现相关症状：${data.get('symptom')}；严重程度：${data.get('severity')}${note ? `；补充说明：${note}` : ''}`;
      activeTask.state = 'done'; activeTask.completedAt = stamp(); activeTask.processedAt = activeTask.completedAt; activeTask.operator = '个案管理师';
      persist('任务提交成功，状态已更新为已完成。');
    } else if (drawerMode === 'follow' && activeTask.kind === 'follow') {
      const note = String(data.get('note') || '').trim();
      if (!note) { const error = drawer.querySelector('.participant-task-validation'); error.hidden = false; error.textContent = '请填写处理记录。'; return; }
      activeTask.state = 'done'; activeTask.note = note; activeTask.processedAt = stamp();
      persist('跟进已完成。');
    } else return;
    close();
  });
  container.addEventListener('click', event => {
    const categoryButton = event.target.closest('[data-task-category]');
    const scopeButton = event.target.closest('[data-task-scope]');
    const action = event.target.closest('[data-task-open]');
    if (categoryButton) select(categoryButton.dataset.taskCategory);
    if (scopeButton) { scope = scopeButton.dataset.taskScope; container.querySelector('.participant-task-notice').hidden = true; remember(); render(); }
    if (action) open(tasks.find(task => task.key === action.dataset.taskOpen), action);
    const taskAction = event.target.closest('[data-task-action]');
    if (taskAction) handleAction(taskAction);
    const more = event.target.closest('[data-task-more]');
    if (more) {
      const wasOpen = !menu.hidden && menuOpener === more;
      closeMenu();
      if (!wasOpen) {
        const task = tasks.find(item => item.key === more.dataset.taskMore);
        menu.innerHTML = taskActionEntries(task).slice(2).map(([value,label])=>actionButton(task,value,label)).join('');
        menu.querySelectorAll('button').forEach(button => button.setAttribute('role', 'menuitem'));
        menuOpener = more; more.setAttribute('aria-expanded', 'true'); menu.hidden = false;
        positionMenu();
        menu.querySelector('button').focus({ preventScroll: true });
      }
    }
    if (event.target.closest('[data-task-add]')) {
      const directory=window.clinicalParticipantDirectory.create();
      const related=visitScope||selectedVisit;
      window.workbenchTaskDialogs.addFollowup({...related,id:related?.id||'',name:related?.name||'参与者跟进',projectId:project,participantId,participant:participantName,trial:directory.projectCatalog[project]});
    }
    if (event.target.closest('[data-task-reset]')) { selectedVisit = null; visit = ''; query = ''; rememberVisit(); container.querySelector('[data-task-search]').value = ''; render(); }
  });
  function handleAction(button) {
    const task = tasks.find(item => item.key === button.dataset.taskKey);
    if (!task || !inScope(task)) return;
    const trigger = menu.contains(button) ? menuOpener : button;
    closeMenu();
    const action = button.dataset.taskAction;
    if(action==='followup'){
      const directory=window.clinicalParticipantDirectory.create();
      const visits=window.clinicalVisitStore.directoryVisits(directory).filter(v=>v.projectId===project&&v.participantId===participantId);
      const related=visits.find(v=>window.participantTaskBelongsToVisit(task,v));
      window.workbenchTaskDialogs.addFollowup({...related,id:related?.id||'',name:related?.name||task.visit||task.name,projectId:project,participantId,participant:participantName,trial:directory.projectCatalog[project]});
    }
    else if(action==='adjust'){if(task.kind==='execute')openExecutionAdjustment(task,trigger);else open(task,trigger,'adjust');}
    else if(action==='complete')open(task,trigger,'follow');
    else if(action==='follow-record')open(task,trigger,'follow');
    else if (action === 'contact') notify(`正在联系${participantName}`);
    else if (action === 'remind') notify(`已向${participantName}发送任务提醒`);
    else if (action === 'issue' && task.kind === 'draft' && task.state === 'draft') open(task, trigger, 'issue');
    else if (action === 'execute' && task.kind === 'execute' && actionable(task) && task.canCaseExecute !== false) open(task, trigger, 'execute');
    else if (action === 'ignore' && actionable(task)) open(task, trigger, 'ignore');
    else if (action === 'record' && task.state === 'none') open(task, trigger, 'record');
    else if (action === 'result' && task.kind==='execute' && task.state==='done') open(task, trigger, 'result');
    else if (action === 'view') open(task, trigger, 'view');
  }
  menu.addEventListener('click', event => { const button = event.target.closest('[data-task-action]'); if (button) handleAction(button); });
  document.addEventListener('click', event => { if (!menu.hidden && !menu.contains(event.target) && !menuOpener?.contains(event.target)) closeMenu(); }, { signal: lifetime.signal });
  document.addEventListener('keydown', event => {
    if (menu.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); closeMenu(); menuOpener?.focus(); }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const buttons = [...menu.querySelectorAll('button')], index = buttons.indexOf(document.activeElement);
      buttons[event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus();
    }
    if (event.key === 'Tab') closeMenu();
  }, { signal: lifetime.signal });
  document.addEventListener('scroll', positionMenu, { capture: true, signal: lifetime.signal });
  window.addEventListener('resize', closeMenu, { signal: lifetime.signal });
  container.querySelector('[data-task-visit]').addEventListener('change', event => { visit = event.target.value; if (visit !== `visit:${selectedVisit?.id}`) selectedVisit = null; rememberVisit(); render(); });
  container.querySelector('[data-task-search]').addEventListener('input', event => { query = event.target.value.trim().toLowerCase(); render(); });
  container.addEventListener('keydown', event => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const buttons = [...tab.parentElement.querySelectorAll('button')];
    const index = buttons.indexOf(tab);
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    const attribute = tab.hasAttribute('data-task-category') ? 'data-task-category' : 'data-task-scope';
    const value = buttons[target].getAttribute(attribute);
    buttons[target].click(); container.querySelector(`[${attribute}="${value}"]`).focus();
  });
  window.addEventListener('workbench-tasks-changed',()=>{tasks=window.loadParticipantTasks(project,participantId);render();},{signal:lifetime.signal});
  const directory = !visitScope && params.get('visitId') ? window.clinicalParticipantDirectory?.create() : null;
  const initialVisit = directory && window.clinicalVisitStore.directoryVisits(directory).find(record => record.projectId === project && record.participantId === participantId && record.id === params.get('visitId'));
  if (initialVisit) filterVisit(initialVisit); else render();
  return { select, filterVisit, getTasks: () => tasks.filter(inScope), destroy: () => { lifetime.abort(); drawer.close(); drawer.remove(); menu.remove(); }, count: key => tasks.filter(task => inScope(task) && task.kind === 'execute' && (key === 'overdue' ? isOverdue(task) : task.state === 'pending'&&!isEnded(task))).length };
};
