(() => {
  const storagePrefix = 'journey-v2-query-resolution:';
  function storedResolution(row) {
    if (!row?.queryId) return null;
    try { return JSON.parse(localStorage.getItem(storagePrefix + row.queryId)); }
    catch { return null; }
  }
  function resolvedQuery(row, record) {
    const solution = record.solution === '无法回复 UNRESOLVABLE' ? '无法解决 UNRESOLVABLE' : record.solution;
    return { ...row, state: 'resolved', solution, note: record.note || '-',
      answerer: record.operator, answered: record.at, closer: record.operator, closed: record.at };
  }
  const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function getRows() {
    const directory = window.clinicalParticipantDirectory.create();
    // The demo directory has hospital names but does not assign center or CRF page numbers.
    const demoCenterCodes = new Map([['第一医院', '001'], ['第二医院', '002'], ['肿瘤专科医院', '003']]);
    const demoCrfPages = new Map([['筛选期:生命体征', '1'], ['筛选期:血常规', '2'],
      ['第1周期第1天（C1D1）:生命体征', '1'], ['第1周期第1天（C1D1）:用药记录', '3']]);
    return demoQueries.map(row => {
      const person = directory.participants.find(person => person.study === row.projectId && person.id === row.id);
      return { ...row, participant: person?.initials || person?.name, participantStatus: person?.status,
        trial: directory.projectCatalog[row.projectId], centerCode: person?.centerCode || demoCenterCodes.get(person?.hospital),
        visitCode: row.visit === '筛选期' ? 'SCR' : row.visit.match(/\bC\d+D\d+\b/)?.[0],
        crfPage: demoCrfPages.get(`${row.visit}:${row.formName}`) };
    });
  }
  const demoQueries = [
      {queryId:'query-001',fields:[{name:'收缩压',index:3},{name:'舒张压',index:3}],state:'open',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'生命体征',title:'新增变量测试',description:'请核对收缩压、舒张压是否均已录入。',solution:'-',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-11 18:05:35',answerer:'-',answered:'-',closer:'-',closed:'-',days:'5',violation:'-',version:'1.20'},
      {queryId:'query-002',fields:[{name:'体温',index:1}],state:'open',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'生命体征',title:'必填提醒3',description:'必填提醒3缺失，请确认！',solution:'-',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-11 18:05:35',answerer:'-',answered:'-',closer:'-',closed:'-',days:'5',violation:'-',version:'1.20'},
      {queryId:'query-003',fields:[{name:'血红蛋白',index:2}],state:'open',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'血常规',title:'HB',description:'HB缺失，请确认！',solution:'-',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-11 18:05:14',answerer:'-',answered:'-',closer:'-',closed:'-',days:'5',violation:'-',version:'1.20'},
      {queryId:'query-004',fields:[{name:'用药名称'}],state:'open',id:'S003',projectId:'CT-2026-001',visit:'第1周期第1天（C1D1）',formName:'用药记录',title:'系统必填质疑',description:'系统必填质疑缺失，请确认！',solution:'-',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-01 14:02:08',answerer:'-',answered:'-',closer:'-',closed:'-',days:'15',violation:'-',version:'1.19'},
      {queryId:'query-005',fields:[{name:'血压',index:3}],state:'open',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'生命体征',title:'血压源资料核对',description:'血压录入值与源资料记录不一致，请核对。',solution:'-',note:'-',queryType:'人工质疑',issuer:'项目监查员',issued:'2026-12-12 09:20:00',answerer:'-',answered:'-',closer:'-',closed:'-',days:'4',violation:'-',version:'1.20'},
      {queryId:'query-006',fields:[{name:'血压',index:3}],state:'resolved',id:'S001',projectId:'CT-2026-001',visit:'筛选期',formName:'生命体征',title:'血压录入格式核对',description:'请核对血压是否按收缩压/舒张压的格式录入。',solution:'数据已修改 DATA CHANGE',note:'已按要求补全格式。',queryType:'系统质疑',issuer:'SYS',issued:'2026-12-10 10:15:00',answerer:'研究护士',answered:'2026-12-10 10:20:00',closer:'研究护士',closed:'2026-12-10 10:20:00',days:'6',violation:'-',version:'1.20'},
      {state:'resolved',id:'S015',projectId:'CT-2026-001',visit:'第1周期第1天（C1D1）',formName:'生命体征',title:'必填提醒3',description:'必填提醒3缺失，请确认！',solution:'已补充数据',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-11-25 18:26:24',answerer:'YHM',answered:'2026-11-26 09:15:11',closer:'SYS',closed:'2026-11-26 09:20:00',days:'21',violation:'-',version:'1.19'},
      {state:'resolved',id:'S003',projectId:'CT-2026-001',visit:'第1周期第1天（C1D1）',formName:'用药记录',title:'系统必填质疑',description:'系统必填质疑缺失，请确认！',solution:'已确认并修正',note:'-',queryType:'系统质疑',issuer:'SYS',issued:'2026-11-20 14:02:08',answerer:'LQY',answered:'2026-11-21 11:32:06',closer:'SYS',closed:'2026-11-21 11:40:16',days:'15',violation:'-',version:'1.19'}
  ];
  const initiallyResolvedIds=new Set(demoQueries.filter(row=>row.queryId&&row.state==='resolved').map(row=>row.queryId));
  function isResolved(row){return initiallyResolvedIds.has(row.queryId)||Boolean(storedResolution(row));}

  function create({fromWorkbench = false} = {}) {
    const template = document.createElement('template');
    template.innerHTML = `
      <dialog class="wb-task-operation wb-query-resolution" aria-labelledby="wb-query-resolution-title" data-query-resolution>
        <form>
          <header><h2 id="wb-query-resolution-title">处理质疑</h2><button type="button" data-dismiss aria-label="关闭弹窗">×</button></header>
          <div class="wb-task-operation-body">
            <dl class="wb-query-facts" aria-label="质疑信息"></dl>
            <label>处理措施<select name="solution" required>
              <option value="">请选择处理措施</option>
              <option>数据已修改 DATA CHANGE</option>
              <option>无需处理 NO ACTION REQUIRED</option>
              <option>无法解决 UNRESOLVABLE</option>
            </select></label>
            <label>备注<textarea name="note" placeholder="请输入备注"></textarea></label>
            <p role="alert" hidden data-resolution-error></p>
          </div>
          <footer><button type="button" data-dismiss>取消</button><button type="submit" class="primary">保存</button></footer>
        </form>
      </dialog>
      <dialog class="wb-task-operation" aria-labelledby="wb-query-history-title" data-query-history-dialog>
        <form method="dialog">
          <header><h2 id="wb-query-history-title">操作记录</h2><button type="submit" aria-label="关闭弹窗">×</button></header>
          <div class="wb-task-operation-body" data-query-events></div>
          <footer><button type="submit">关闭</button></footer>
        </form>
      </dialog>
    `;
    const historyDialog = template.content.querySelector('[data-query-history-dialog]');
    const resolveDialog = template.content.querySelector('[data-query-resolution]');
    const resolveForm = resolveDialog.querySelector('form');
    const saveError = resolveDialog.querySelector('[data-resolution-error]');
    document.body.append(template.content);
    let activeQuery;
    function historyEvent(status, title, fields) {
      const details = fields.map(([label, value]) => `<dt>${label}</dt><dd>${safe(value || '-')}</dd>`).join('');
      return `<section class="wb-query-event"><span class="wb-query-event-status" data-status="${status}">${status}</span>
        <div><h3>${title}</h3><dl>${details}</dl></div></section>`;
    }
    function openHistory(row) {
      if (!row || historyDialog.open) return;
      const opened = historyEvent('OPEN', '发起质疑', [
        ['操作人', row.issuer], ['操作时间', row.issued],
        ['质疑描述', row.description], ['质疑类型', row.queryType]
      ]);
      const closed = row.state === 'resolved' ? historyEvent('CLOSE', '关闭质疑', [
        ['操作人', row.closer], ['操作时间', row.closed],
        ['处理措施', row.solution], ['备注', row.note]
      ]) : '';
      historyDialog.querySelector('[data-query-events]').innerHTML = opened + closed;
      window.showQuietDialog(historyDialog);
    }
    function openResolution(row) {
      if (!row?.queryId || row.state !== 'open' || storedResolution(row)) return;
      activeQuery = row;
      resolveForm.reset();
      saveError.hidden = true;
      const fields = row.fields?.length ? row.fields : [{}];
      const links = fields.map(field => {
        const form = field.formName || row.formName;
        if (!form) return '—';
        const params = new URLSearchParams({ project: row.projectId, id: row.id, name: row.participant,
          status: row.participantStatus, tab: 'data-entry', visitName: field.visit || row.visit, crfName: form });
        if (fromWorkbench) params.set('from', 'workbench');
        if (Number.isInteger(field.index)) params.set('crfField', field.index);
        const label = field.name ? form + '-' + field.name : form;
        return `<a href="participant.html?${safe(params.toString())}" target="_blank" rel="noopener">${safe(label)}</a>`;
      }).join('、');
      const facts = [['中心编号', row.centerCode], ['参与者编号', row.id],
        ['访视编号', row.visitCode], ['CRF页码', row.crfPage], ['质疑来自', row.issuer + ' · ' + row.issued]];
      resolveDialog.querySelector('dl').innerHTML = facts.map(([label, value]) =>
        `<div><dt>${label}</dt><dd>${safe(value ?? '—')}</dd></div>`).join('') +
        '<div><dt>质疑状态</dt><dd class="wb-query-status-with-history">OPEN<button type="button" class="wb-query-action wb-query-history-link" data-query-view-history aria-haspopup="dialog">查看过程</button></dd></div>' +
        `<div class="wb-query-field-links"><dt>质疑字段</dt><dd>${links}</dd></div>` +
        `<div class="wb-query-description"><dt>质疑描述</dt><dd>${safe(row.description ?? '—')}</dd></div>`;
      window.showQuietDialog(resolveDialog);
    }
    resolveDialog.addEventListener('click', event => {
      if (event.target.closest('[data-dismiss]')) resolveDialog.close();
      if (event.target.closest('[data-query-view-history]')) openHistory(activeQuery);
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
      resolveDialog.close();
      window.dispatchEvent(new CustomEvent('participant-query-resolution', { detail: { queryId: row.queryId, record } }));
    });

    window.addEventListener('storage', event => {
      if (!resolveDialog.open || !activeQuery?.queryId ||
          event.key !== storagePrefix + activeQuery.queryId || !storedResolution(activeQuery)) return;
      if (historyDialog.open) historyDialog.close();
      resolveDialog.close();
    });
    return { openResolution, openHistory };
  }
  window.clinicalQueryDialogs = { create, getRows, storagePrefix, storedResolution, resolvedQuery, isResolved };
})();
