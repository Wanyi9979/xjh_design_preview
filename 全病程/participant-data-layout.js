/* Keep the entry fields scrollable and their actions outside the scroll area. */
(() => {
 const workspace = document.querySelector('#data-entry-workspace');
 const form = workspace?.querySelector('.data-form-panel');
 if (!form) return;
 const nav = workspace.querySelector('.data-entry-nav');
 const empty = nav?.querySelector('.crf-filter-empty');
 if (empty && !empty.querySelector('.crf-filter-empty-illustration')) {
  const illustration = document.createElement('img');
  illustration.className = 'crf-filter-empty-illustration';
  illustration.src = 'figma-clinical-assets/visit-crf-empty.svg';
  illustration.alt = '';
  const label = document.createElement('span');
  label.textContent = empty.textContent.trim();
  empty.replaceChildren(illustration, label);
 }
 const search = nav?.querySelector('.data-search');
 const stateLabel = nav?.querySelector('.data-state-filter');
 if (search && stateLabel) {
  const combined = document.createElement('div');
  combined.className = 'data-search-filter';
  stateLabel.querySelector('span')?.classList.add('sr-only');
  search.before(combined);
  combined.append(stateLabel, search);
 }
 const fields = document.createElement('div');
 fields.className = 'profile-data-fields';
 const rows = [...form.querySelectorAll(':scope > .data-form-row')];
 rows[0]?.before(fields);
 fields.append(...rows);
 const context = document.createElement('p');
 context.className = 'profile-data-context';
 const visitName = document.createElement('span');
 const amendmentHint = document.createElement('span');
 amendmentHint.className = 'profile-data-amendment-hint';
 amendmentHint.textContent = '点击字段可修改数据';
 context.append(visitName, amendmentHint);
 form.querySelector('.data-form-head').after(context);
 const updateContext = () => {
  const selected = workspace.querySelector('.data-crf-card[aria-selected=true]');
  const head = selected?.closest('.data-cycle-group')?.querySelector('.data-cycle-head');
  visitName.textContent = head?.textContent.replace(/\d+\/\d+\s*$/, '').trim() || '选择左侧访视与 CRF，录入对应研究数据';
 };
 window.addEventListener('journey-v2-clinical-crf-select', updateContext);
 updateContext();

 const queryParams=new URLSearchParams(location.search);
 const fieldIndex=queryParams.get('crfField');
 const selected=workspace.querySelector('.data-crf-card[aria-selected=true]');
 if(queryParams.get('tab')==='data-entry'&&/^\d+$/.test(fieldIndex??'')&&
    selected?.dataset.crf===queryParams.get('crfName')&&
    selected.closest('.data-cycle-group')?.querySelector('.data-cycle-name')?.textContent===queryParams.get('visitName')){
  const row=document.getElementById('entry-field-'+fieldIndex)?.closest('.data-form-row');
  if(row){
   row.classList.add('is-query-target');
   requestAnimationFrame(()=>row.scrollIntoView({block:'nearest'}));
   window.addEventListener('journey-v2-clinical-crf-select',({detail})=>{
    if(detail.name!==selected.dataset.crf||detail.cycle!==Number(selected.dataset.dataVisit))row.classList.remove('is-query-target');
   });
  }
 }
})();
