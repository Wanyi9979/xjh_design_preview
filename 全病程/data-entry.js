(()=>{
 const workspace=document.getElementById('data-entry-workspace');if(!workspace)return;
 const panel=workspace.querySelector('.data-upload-panel'), fields=[...workspace.querySelectorAll('.data-form-row input[type=text]')], status=workspace.querySelector('.data-form-status');
 const assets='figma-clinical-assets/';let files=[],selected=null,source=null,zoom=1,rotation=0,serial=0;let draftMissingRequired=new Set();let pendingSourceChoices=new Map(),resolvedSourceChoiceFields=new Set(),activeSourceChoiceIndex=null,selectedSourceChoiceIndex=null;
 const origins=new Map();const labels=['检查日期','肿瘤大小','结节数目','影像结论'];
 const referenceCategories=['化验单','检查记录','会诊病历','基因检测','术后病理','活检病理'];
 const referenceItems=[
  {name:'血常规报告-1',date:'2025-08-30',category:'化验单',type:'图片',cycle:'筛选期',source:'访视数据-化验单',url:assets+'visit-direct-report.png',crfs:['血常规','生命体征'],values:['2025/08/30','6.0','125','210'],origins:[[0,[14,6,40,5]],[1,[20,30,24,5]],[2,[20,37,24,5]],[3,[20,44,24,5]]]},
  {name:'血常规报告-2',date:'2025-08-30',category:'化验单',type:'图片',cycle:'筛选期',source:'访视数据-化验单',url:assets+'entry-lab-report.png',crfs:['血常规']},
  {name:'肝肾功能报告-1',date:'2025-10-15',category:'化验单',type:'图片',cycle:'第1周期第1天',source:'访视数据-化验单',url:assets+'visit-report-2.png',crfs:['实验室检查']},
  {name:'肝肾功能报告-2',date:'2025-10-15',category:'化验单',type:'图片',cycle:'第1周期第1天',source:'访视数据-化验单',url:assets+'visit-report-3.png',crfs:['实验室检查']},
  {name:'CT检查记录',date:'2025-11-10',category:'检查记录',type:'图片',cycle:'筛选期',source:'访视数据-检查记录',url:assets+'visit-report-1.png',crfs:['CT检查','影像结论'],values:['2025/11/10','2.5','1','右肺中叶结节，考虑占位性病变，建议结合临床。'],origins:[[0,[12,6,45,5]],[1,[17,48,28,5]],[3,[12,70,62,7]]]},
  {name:'会诊病历',date:'2025-11-12',category:'会诊病历',type:'图片',cycle:'筛选期',source:'访视数据-会诊病历',url:assets+'v1-report.png',crfs:['CT检查']},
  {name:'基因检测报告',date:'2025-11-18',category:'基因检测',type:'图片',cycle:'筛选期',source:'访视数据-基因检测',url:assets+'visit-design-report.png',crfs:['实验室检查']},
  {name:'术后病理报告',date:'2025-11-22',category:'术后病理',type:'图片',cycle:'筛选期',source:'访视数据-术后病理',url:assets+'entry-source-report.png',crfs:['CT检查']},
  {name:'活检病理报告',date:'2025-11-25',category:'活检病理',type:'图片',cycle:'筛选期',source:'访视数据-活检病理',url:assets+'visit-report-3.png',crfs:['CT检查']}
 ];
 const visitContexts=[
  {label:'筛选期',target:'2025-08-30',window:7},
  {label:'第1周期第1天（C1D1）',target:'2025-10-15',window:3},
  {label:'第1周期第15天（C1D15）',target:'2025-11-12',window:7}
 ];
 const crfCategoryMap={'血常规':'化验单','实验室检查':'化验单','CT检查':'检查记录'};
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const picker=document.createElement('input');picker.type='file';picker.accept='.jpg,.jpeg,.png,.pdf';picker.multiple=true;picker.hidden=true;workspace.append(picker);
 fields.forEach((input,i)=>{
   input.id='entry-field-'+i;
   const label=input.previousElementSibling;
   label.htmlFor=input.id;
   const actions=document.createElement('span');
   actions.className='entry-field-actions';
   actions.innerHTML='<button type="button" class="entry-field-query" aria-label="处理质疑" title="处理质疑" hidden><img src="figma-clinical-assets/source-link.svg" alt=""></button><button type="button" class="entry-source" hidden>溯源</button><button type="button" class="entry-source-choice" data-field="'+i+'" aria-label="多个来源待确认" title="AI 从多份资料识别到不同结果，请核对后选择" hidden><img src="figma-clinical-assets/source-choice-warning.svg" alt=""><span>2个来源待确认</span><span aria-hidden="true">›</span></button>';
   const queryButton=actions.querySelector('.entry-field-query');
   queryButton.dataset.field=i;
   const queryCount=document.createElement('span');
   queryCount.className='entry-field-query-count';
   queryCount.setAttribute('aria-hidden','true');
   queryCount.hidden=true;
   queryButton.append(queryCount);
   actions.querySelector('.entry-source').dataset.field=i;
   label.append(actions);
   input.addEventListener('input',()=>{
     markFilled();
     if(!isSubmitted()&&input.value.trim()){clearDraftMissing(i);resolveSourceChoiceManually(i);}
   });
 });
 function refreshFieldQueries(){
   const queries=window.participantCrfCatalog.queryFields(activeCycle,activeCrf);
   workspace.querySelectorAll('.entry-field-query').forEach((button,index)=>{
     const entries=queries.get(index)||[];
     const pending=entries.filter(query=>!query.resolved).length;
     const handled=entries.length-pending;
     const resolved=pending===0&&handled>0;
     const count=button.querySelector('.entry-field-query-count');
     count.hidden=pending===0;
     count.textContent=pending||'';
     button.classList.toggle('is-resolved',resolved);
     button.title=entries.length>1
       ? '查看质疑：'+[pending?pending+' 条待处理':'',handled?handled+' 条已处理':''].filter(Boolean).join('，')
       : (resolved?'查看质疑操作记录':'处理质疑');
     button.setAttribute('aria-label',button.title);
     if(entries.length>1){
       button.setAttribute('aria-haspopup','dialog');
       button.setAttribute('aria-controls','entry-query-picker');
       button.setAttribute('aria-expanded',String(queryPickerAnchor===button));
     }else{
       for(const attribute of ['aria-haspopup','aria-controls','aria-expanded'])button.removeAttribute(attribute);
     }
     button.hidden=!entries.length;
   });
 }
 let activeCrf='CT检查',activeCycle=2;const crfStates=new Map();
 const lymphRow=workspace.querySelector('input[name=lymph]').closest('.data-form-row');
 const lymphSource=document.createElement('button');
 lymphSource.type='button';lymphSource.className='entry-source';lymphSource.textContent='溯源';lymphSource.hidden=true;lymphSource.dataset.field=fields.length;
 lymphRow.querySelector('label').append(lymphSource);
 const sourceChoicePopover=document.createElement('section');sourceChoicePopover.className='entry-source-choice-popover';sourceChoicePopover.hidden=true;sourceChoicePopover.tabIndex=-1;sourceChoicePopover.setAttribute('role','dialog');sourceChoicePopover.setAttribute('aria-label','选择数据值');document.body.append(sourceChoicePopover);
 function sourceChoiceAnchor(index){return workspace.querySelector('.entry-source-choice[data-field="'+index+'"]');}
 function positionSourceChoicePopover(){
  if(sourceChoicePopover.hidden||activeSourceChoiceIndex===null)return;
  const anchor=sourceChoiceAnchor(activeSourceChoiceIndex);if(!anchor?.isConnected){closeSourceChoicePopover();return;}
  const rect=anchor.getBoundingClientRect(),width=sourceChoicePopover.offsetWidth||400,height=sourceChoicePopover.offsetHeight||160;
  let top=rect.bottom+6;if(top+height>innerHeight-8)top=Math.max(8,rect.top-height-6);
  sourceChoicePopover.style.top=top+'px';sourceChoicePopover.style.left=Math.max(8,Math.min(rect.right-width,innerWidth-width-8))+'px';
 }
 function closeSourceChoicePopover(){sourceChoicePopover.hidden=true;activeSourceChoiceIndex=null;selectedSourceChoiceIndex=null;}
 function renderSourceChoicePopover(index,choices){
  sourceChoicePopover.innerHTML='<div class="entry-source-choice-title">选择数据值</div><div class="entry-source-choice-options" role="radiogroup">'+choices.map((choice,i)=>'<div class="entry-source-choice-option"><label><input type="radio" name="entry-source-choice-value" value="'+i+'" '+(selectedSourceChoiceIndex===i?'checked':'')+'><span>'+escape(choice.value)+'</span></label><button type="button" data-view-source="'+i+'" aria-label="查看来源：'+escape(choice.fileName)+'">查看来源</button></div>').join('')+'</div><button type="button" class="entry-source-choice-confirm" data-confirm-source-choice '+(selectedSourceChoiceIndex===null?'disabled':'')+'>确认</button>';
  sourceChoicePopover.hidden=false;positionSourceChoicePopover();
 }
 function openSourceChoicePopover(index){const choices=pendingSourceChoices.get(index);if(!choices)return;if(activeSourceChoiceIndex===index&&!sourceChoicePopover.hidden){closeSourceChoicePopover();return;}activeSourceChoiceIndex=index;selectedSourceChoiceIndex=null;renderSourceChoicePopover(index,choices);}
 function updateSourceChoiceControls(){
   workspace.querySelectorAll('.entry-source-choice').forEach(button=>{
     const count=pendingSourceChoices.get(+button.dataset.field)?.length||0;
     button.hidden=!count||isSubmitted()||isFrozen();
     if(count){
       const label=count+'个来源待确认';
       button.querySelector('span').textContent=label;
       button.setAttribute('aria-label',label);
     }
   });
 }
 function configureSourceChoice(cycle,name,saved,state){
  pendingSourceChoices.clear();resolvedSourceChoiceFields=new Set(saved?.sourceChoiceResolved||[]);
  const params=new URLSearchParams(location.search),demoParticipant=params.get('project')==='CT-2026-001'&&(params.get('id')||'S001')==='S001';
  if(demoParticipant&&cycle===2&&name==='CT检查'&&['未录入','草稿'].includes(state)&&!resolvedSourceChoiceFields.has(1)&&!fields[1].value.trim()){
   pendingSourceChoices.set(1,[
    {value:'2.5 cm',fileId:'vm-example-2-CT-check-primary',fileName:'C1D15_胸部CT影像报告.png',rect:[39,50,18,5]},
    {value:'3.0 cm',fileId:'vm-example-2-CT-check-review',fileName:'C1D15_影像复核报告.png',rect:[39,50,18,5]}
   ]);
   const candidates=pendingSourceChoices.get(1).flatMap(choice=>{
    const item=[...materials.items.values()].find(item=>item.cycle===cycle&&
      (item.id===choice.fileId||item.sourceChoiceRootId===choice.fileId)&&materialLinks(item,cycle).includes(name));
    if(!item)return [];
    if(!item?.recognizedValues)return [choice];
    const value=item.recognizedValues[name]?.[1];
    return value?[{...choice,value,fileId:item.id,fileName:item.name,rect:undefined}]:[];
   });
   if(candidates.length)pendingSourceChoices.set(1,candidates);else pendingSourceChoices.delete(1);
   // Until a source is chosen, the field has competing origins and must not
   // expose the single-source "溯源" action.
   origins.delete(1);
  }
  updateSourceChoiceControls();
 }
 function saveSourceChoiceResolution(index,value,choice){
  const record=window.participantCrfCatalog.read(activeCycle,activeCrf)||{},values=[...(record.values||[])];values[index]=value;
  const sourceChoiceSources={...(record.sourceChoiceSources||{})};
  if(choice)sourceChoiceSources[index]={fileId:choice.fileId,rect:choice.rect,value};else delete sourceChoiceSources[index];
  const sourceChoiceResolved=[...new Set([...(record.sourceChoiceResolved||[]),index])];
  window.participantCrfCatalog.save(activeCycle,activeCrf,{...record,values,sourceChoiceSources,sourceChoiceResolved});
  resolvedSourceChoiceFields.add(index);
 }
 function resolveSourceChoiceManually(index){
  if(!pendingSourceChoices.has(index)&&!(resolvedSourceChoiceFields.has(index)&&origins.has(index)))return;
  try{saveSourceChoiceResolution(index,fields[index].value,null);}catch{message('字段修改未保存');return;}
  pendingSourceChoices.delete(index);origins.delete(index);if(source===index)source=null;
  if(activeSourceChoiceIndex===index)closeSourceChoicePopover();
  updateSourceChoiceControls();refreshSources();
 }
 sourceChoicePopover.addEventListener('change',event=>{const radio=event.target.closest('input[name="entry-source-choice-value"]');if(!radio)return;selectedSourceChoiceIndex=Number(radio.value);const confirm=sourceChoicePopover.querySelector('[data-confirm-source-choice]');if(confirm)confirm.disabled=false;});
 sourceChoicePopover.addEventListener('click',event=>{
  const view=event.target.closest('[data-view-source]');
  if(view){const index=activeSourceChoiceIndex,choice=pendingSourceChoices.get(index)?.[Number(view.dataset.viewSource)];if(!choice)return;const item=materials.items.get(choice.fileId);if(!item){message('来源资料正在准备，请稍后重试');return;}origins.set(index,{file:choice.fileId,rect:choice.rect});selected=choice.fileId;source=index;zoom=1;rotation=0;render();renderSourceChoicePopover(index,pendingSourceChoices.get(index));return;}
  if(!event.target.closest('[data-confirm-source-choice]'))return;
  const index=activeSourceChoiceIndex,choice=pendingSourceChoices.get(index)?.[selectedSourceChoiceIndex];if(!choice)return;
  try{saveSourceChoiceResolution(index,choice.value,choice);}catch{message('来源选择未保存，请重试');return;}
  fields[index].value=choice.value;origins.set(index,{file:choice.fileId,rect:choice.rect});pendingSourceChoices.delete(index);clearDraftMissing(index);
  if(selected!==choice.fileId||source!==index)source=null;
  closeSourceChoicePopover();markFilled();updateSourceChoiceControls();refreshSources();message('已采用 '+choice.value+'，可通过溯源查看对应资料');
 });
 document.addEventListener('click',event=>{if(sourceChoicePopover.hidden)return;if(sourceChoicePopover.contains(event.target)||event.target.closest('.entry-source-choice'))return;closeSourceChoicePopover();});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!sourceChoicePopover.hidden)closeSourceChoicePopover();});
 window.addEventListener('resize',positionSourceChoicePopover);window.addEventListener('scroll',positionSourceChoicePopover,true);
 function selectCrf({cycle,name}){
   discardFieldChanges();
   closeSourceChoicePopover();
   closeQueryPicker();
   if(amendmentState&&(activeCrf!==name||activeCycle!==cycle)){
     crfStates.set(activeCycle+':'+activeCrf,{
       values:fields.map(f=>f.value),radios:lymphInputs.map(r=>r.checked),files,selected,origins:new Map(origins),
       draftMissingRequired:[...draftMissingRequired],sourceChoiceResolved:[...resolvedSourceChoiceFields]
     });
   }
   activeCrf=name;
   activeCycle=cycle;
   const scope=cycle+':'+name,session=crfStates.get(scope);
   crfStates.delete(scope);
   const catalog=window.participantCrfCatalog,record=catalog.read(cycle,name);
   const saved=session?{...record,...session}:record;
   const template=catalog.templateName(cycle,name);
   const titles=template==='血常规'?['检查日期','白细胞计数（×10⁹/L）','血红蛋白（g/L）','血小板计数（×10⁹/L）']:
     template==='生命体征'?['测量日期','体温（℃）','脉搏（次/分）','血压（mmHg）']:
     template==='CT检查'?['检查日期','肿瘤大小','结节数目','影像结论']:['记录日期','检查结果','补充记录','备注'];
   labels.splice(0,4,...titles);
   fields.forEach((field,index)=>{
     field.previousElementSibling.firstChild.textContent=titles[index]+' ';
     field.value=saved.values?.[index]||'';
   });
   lymphInputs.forEach((r,index)=>{r.checked=Boolean(saved.radios?.[index]);});
   lymphRow.hidden=template!=='CT检查';
   files=saved.files||[];
   selected=saved.selected||null;
   origins.clear();
   saved.origins?.forEach((value,index)=>origins.set(index,value));
   draftMissingRequired=new Set(saved.draftMissingRequired||[]);
   refreshDraftMissing();
   source=null;zoom=1;rotation=0;
   const displayState=catalog.displayState(record);
   status.textContent=displayState;
   status.classList.remove('is-filled');
   setReadOnlyState(displayState);
   configureSourceChoice(cycle,name,saved,displayState);
   if(fields.some(field=>field.value))markFilled();
   refreshFieldQueries();
   buttons[1].textContent='提交数据';
   buttons[1].dataset.phase='submit';
   render();
 }
 window.addEventListener('journey-v2-clinical-crf-select',e=>{
   const {cycle,name}=e.detail;
   if(cycle===activeCycle&&name===activeCrf&&amendmentTargets().length)return;
   selectCrf(e.detail);
   const catalog=window.participantCrfCatalog,record=catalog.read(cycle,name);
   const state=catalog.displayState(record);
   if(state==='无需录入')return;
   const isOriginal=catalog.templateName(cycle,name)===name;
   const ctDemoSource=record.sourceChoiceSources?.[0]?.fileId;
   if(state==='草稿'&&ctDemoSource==='vm-example-2-CT-check-primary'&&materials.items.has(ctDemoSource)){
     if(selected==null)select(ctDemoSource);
   }else if(isOriginal&&state!=='未录入'&&!files.length){
     demo(false);
   }else if(isOriginal&&['已提交','已SDV','已电子签名','已冻结'].includes(state)&&files.length&&!files[0].supplement&&!origins.size){
     const rects=[[11,2,52,5],[10.93,57.8,51.96,4.32],[10.93,67,24,5],[10.93,72,65,7]];
     fields.forEach((field,i)=>{if(field.value)origins.set(i,{file:files[0].id,rect:rects[i]});});
     refreshSources();
   }
   restoreFieldSources(e.detail);
   if(isSubmitted())restoreSupplements();
 });
 function markFilled(){status.classList.add('is-filled');}
 function refreshSources(){workspace.querySelectorAll('.entry-source').forEach(b=>{const index=+b.dataset.field;b.hidden=!origins.has(index)||pendingSourceChoices.has(index);b.setAttribute('aria-pressed',String(source===index));});}
 function message(t){workspace.querySelector('.entry-feedback')?.remove();const el=document.createElement('div');el.className='entry-feedback';el.role='status';el.textContent=t;(panel.hidden?amendmentForm:panel).append(el);setTimeout(()=>el.remove(),4000);}
 window.addEventListener('crf-entry-feedback',event=>message(event.detail));
 function select(id){
   const scrollTop=panel.querySelector('.vm-scroll')?.scrollTop||0;
   selected=id;source=null;zoom=1;rotation=0;render();
   const list=panel.querySelector('.vm-scroll');
   if(list)list.scrollTop=scrollTop;
 }
 function stepPreview(action){
   const thumbs=[...panel.querySelectorAll('.vm-linked [data-file], .vm-material-group[open] [data-file]')];
   if(!thumbs.length)return;
   const index=thumbs.findIndex(thumb=>thumb.dataset.file===selected);
   const next=index<0?(action==='next'?0:thumbs.length-1):(index+(action==='next'?1:-1)+thumbs.length)%thumbs.length;
   select(thumbs[next].dataset.file);
 }
 function fit(){
   const stage=panel.querySelector('.entry-stage');
   const picture=stage?.querySelector('.entry-picture');
   const img=picture?.querySelector('img');
   if(!img?.naturalWidth)return;
   const noticeHeight=stage.querySelector('.vm-recognition-notice')?.offsetHeight||0;
   const scale=Math.max(0,Math.min((stage.clientWidth-24)/img.naturalWidth,(stage.clientHeight-112-noticeHeight)/img.naturalHeight));
   picture.style.width=img.naturalWidth*scale+'px';
   picture.style.height=img.naturalHeight*scale+'px';
   picture.style.transform=`rotate(${rotation}deg) scale(${zoom})`;
 }
 function linkedToActive(f){return (f.linkedCrfs||[]).some(c=>c.cycle===activeCycle&&c.name===activeCrf);}
 function sourceDataHref(planId,recordId){const url=new URL(location.href);url.searchParams.set('tab','source-data');url.searchParams.delete('visitIndex');url.searchParams.set('sourcePlan',planId);if(recordId!==undefined&&recordId!==null)url.searchParams.set('sourceRecord',recordId);else url.searchParams.delete('sourceRecord');return url.pathname+url.search;}
 new ResizeObserver(fit).observe(panel);
 function isSubmitted(){return amendableStates.has(amendmentState);}
 function isFrozen(){return amendmentState==='已冻结';}
 function legacyKey(f){return 'legacy:'+supplementScope()+':'+f.id;}
 function activeFiles(){return files.filter(f=>!materials.items.has(legacyKey(f)));}
 function visitFiles(){return [...materials.linkedInOrder(activeCycle,activeCrf,activeFiles()),...materials.pending(activeCycle),...materials.otherLinked(activeCycle,activeCrf)];}
 const materials=window.createVisitMaterials({catalog:window.participantCrfCatalog,
   context:()=>({cycle:activeCycle,name:activeCrf,selected}),escape,
   currentValues:(cycle,name)=>cycle===activeCycle&&name===activeCrf?fields.map(field=>field.value):null,
   clearCurrentPrefillFields:(cycle,name,indexes)=>{if(cycle===activeCycle&&name===activeCrf)indexes.forEach(index=>{if(fields[index])fields[index].value='';});},
   changed:refreshMaterialRail});
 window.addEventListener('journey-v2-clinical-crf-select',materials.tree);
 function referenceButton(empty=false){
   if(isFrozen())return '';
   return '<button class="entry-reference-fab'+(empty?' entry-empty-reference-fab':'')+
     '" data-action="reference" aria-label="引用数据" title="引用数据"></button>';
 }
 function railMarkup(){
   const scope=activeCycle+':'+activeCrf,oldRail=panel.querySelector('.vm-rail');
   const expanded=new Set(oldRail?.dataset.scope===scope?[...oldRail.querySelectorAll('[data-material-group][open]')].map(group=>group.dataset.materialGroup):[]);
   return '<div class="entry-rail vm-rail" aria-label="资料列表" data-scope="'+escape(scope)+'">'+(isFrozen()?'':'<button class="entry-add" data-action="upload" data-caption="上传" aria-label="上传资料">＋</button>')+
     materials.rail(activeCycle,activeCrf,activeFiles(),expanded)+referenceButton()+'</div>';
 }
 function refreshMaterialRail(){
   if(panel.hidden)return;
   const rail=panel.querySelector('.vm-rail'),current=visitFiles().find(f=>f.id===selected);
   const lostSelection=selected!=null&&!current;
   const scrollTop=lostSelection?0:(rail?.querySelector('.vm-scroll')?.scrollTop||0);
   if(!rail||!current||!panel.querySelector('.entry-stage'))render();
   else {
     rail.outerHTML=railMarkup();
     const controls=panel.querySelector('.entry-image-actions');
     const markup=materialActions(current);
     if(controls.dataset.markup!==markup){
       controls.innerHTML=markup;
       controls.dataset.markup=markup;
     }
     const notice=panel.querySelector('.vm-recognition-notice');
     const showNotice=current.phase==='recognition-error';
     if(notice.hidden===showNotice){
       notice.hidden=!showNotice;
       fit();
     }
   }
   const list=panel.querySelector('.vm-scroll');
   if(list)list.scrollTop=scrollTop;
 }
 function materialLinks(file,cycle=activeCycle){return materials.linksFor(file,cycle);}
 function canReplaceForCurrentCrf(file){
   if(!file||file.kind==='form'||file.fieldAttachment||file.phase==='recognizing')return false;
   if(!materialLinks(file,activeCycle).includes(activeCrf))return false;
   const catalog=window.participantCrfCatalog;
   return materials.canChangeAssociation(catalog.displayState(catalog.read(activeCycle,activeCrf)),true);
 }
 function materialActions(file){
   if(file.fieldAttachment)return '<span class="entry-crf-count">字段溯源文件</span>';
   const links=materialLinks(file,file.cycle??activeCycle),count=links.length;
   const linked=count>0;
   const label=count?'已关联 <b>'+count+'</b> 个 CRF':'未关联CRF';
   const currentLinked=links.includes(activeCrf);
   const state=window.participantCrfCatalog.displayState(window.participantCrfCatalog.read(activeCycle,activeCrf)||{});
   const currentAction=materials.canChangeAssociation(state,currentLinked)?'<button type="button" class="entry-current-link" data-action="current-link">'+(currentLinked?'解除关联':'关联当前 CRF')+'</button>':'';
   if(file.phase==='recognizing')return amendableStates.has(state)?currentAction:'';
   return '<button type="button" data-action="links" class="entry-crf-count">'+label+'</button>'+
     (linked?(canReplaceForCurrentCrf(file)?'<button type="button" data-action="replace">更换</button>':''):'<button type="button" data-action="delete">删除</button>')+
     currentAction;
 }
 function recognitionNotice(file){
   const hidden=file.phase==='recognition-error'?'':' hidden';
   return '<div class="vm-recognition-notice"'+hidden+'><span role="status">内容识别失败，请重新识别</span>'+
     '<button type="button" data-retry="'+escape(file.id)+'">重新识别</button></div>';
 }
 function render(){
   refreshSources();
   if(panel.hidden){panel.replaceChildren();return;}
   const available=visitFiles();
   let current=available.find(f=>f.id===selected);
   if(selected!=null&&!current){
     current=available[0];
     selected=current?.id??null;
     source=null;zoom=1;rotation=0;
   }
   if(!current){
     if(available.length){
       panel.innerHTML=`<div class="entry-viewer"><div class="entry-empty"><div class="entry-empty-actions"><p>选择右侧资料查看</p></div></div>${railMarkup()}</div>`;
       return;
     }
     const submitted=isSubmitted();
     if(isFrozen()){
       panel.innerHTML=`<div class="entry-empty"><div class="entry-empty-actions"><p>该 CRF 已冻结，不支持继续上传资料</p></div>${referenceButton(true)}</div>`;
       return;
     }
     const upload=`<div class="entry-empty-actions"><button type="button" class="entry-source-tile entry-upload-trigger" data-action="upload">
          <img class="entry-cloud" src="figma-clinical-assets/upload-cloud.png" alt="" width="56" height="56">
          <strong>${submitted?'补充资料':'上传访视资料'}</strong><span>JPG / PNG / PDF · 单份小于 5 MB</span>
        </button></div>`;
     const example=submitted?'':'<button type="button" class="entry-demo-link" data-action="demo">查看 CT 检查的 AI 溯源示例</button>';
     panel.innerHTML=`<div class="entry-empty">${upload}${example}${referenceButton(true)}</div>`;
     return;
   }
 const box=source!==null?origins.get(source):null;
 const sourceLabel=current.kind==='form'?current.name:current.referenced?'关联全病程已有数据':'直接上传';
 const sourcePlanId=current.sourcePlanId||(current.kind==='form'?'survey':'');
 const sourceMarkup=sourcePlanId?`<a class="entry-material-source entry-material-source-link" href="${escape(sourceDataHref(sourcePlanId,current.sourceRecordId))}" target="_blank" rel="noopener" title="在新窗口打开对应访视计划">来源：${escape(sourceLabel)}</a>`:`<div class="entry-material-source">来源：${escape(sourceLabel)}</div>`;
 panel.innerHTML=`${current.demo||current.referenced||current.managed||current.supplement||current.fieldAttachment?'':'<div class="entry-notice">本地预览 · AI 识别服务尚未接入，请手动录入字段</div>'}<div class="entry-viewer"><div class="entry-stage ${current.kind==='form'?'is-questionnaire':''}">${recognitionNotice(current)}${sourceMarkup}<div class="entry-image-actions">${materialActions(current)}</div>${current.kind==='form'?questionnaire(current):current.pdf?`<object class="entry-pdf" data="${escape(current.url)}" type="application/pdf"><a href="${escape(current.url)}" target="_blank">打开 PDF 预览</a></object>`:`<div class="entry-picture"><img src="${escape(current.url)}" alt="${escape(current.name)}">${box?.rect&&box.file===current.id?`<div class="entry-source-box" aria-label="${labels[source]}的来源区域" style="left:${box.rect[0]}%;top:${box.rect[1]}%;width:${box.rect[2]}%;height:${box.rect[3]}%"></div>`:''}</div>`}${current.kind==='form'?'':`<div class="entry-tools">${[['previous','上一张','entry-prev.svg'],['left','向左旋转','entry-rotate-left.svg'],['right','向右旋转','entry-rotate-right.svg'],['out','缩小','entry-zoom-out.svg'],['in','放大','entry-zoom-in.svg'],['next','下一张','entry-next.svg']].map(([action,label,img])=>`<button data-action="${action}" aria-label="${label}" title="${label}"><img src="${assets+img}" alt=""></button>`).join('')}</div>`}</div>${railMarkup()}</div>`;
 panel.querySelector('.entry-picture img')?.addEventListener('load',fit);fit();}

 function questionnaire(file){return `<div class="entry-questionnaire"><header><h3>不良反应问卷</h3><p>提交时间：2025-11-10 17:08:13</p></header>${file.questions.map((q,i)=>`<section class="entry-question"><div class="entry-question-title"><h4>${escape(q.title)}</h4></div><span class="entry-question-kind">${q.type}</span><div class="entry-question-options">${q.options.map((o,j)=>`<div><img src="${assets+(q.answers.includes(j)?(q.type==='单选'?'entry-answer-radio.png':'entry-answer-check.png'):'entry-answer-empty.png')}" alt="${q.answers.includes(j)?'已选':'未选'}">${escape(o)}</div>`).join('')}</div></section>`).join('')}</div>`;}
 const questionEditor=document.createElement('dialog');questionEditor.className='entry-replacement';questionEditor.setAttribute('aria-label','编辑问卷题目');document.body.append(questionEditor);
 const entryQuestionAudit=document.createElement('dialog');entryQuestionAudit.className='v1-audit';entryQuestionAudit.setAttribute('aria-label','稽查轨迹');document.body.append(entryQuestionAudit);
 function showEntryQuestionAudit(index){const file=files.find(f=>f.id===selected),q=file?.questions?.[index];if(!q)return;const history=q.history||[],answerText=answers=>answers.map(i=>q.options[i]).join('、')||'未填写',initial=history.length?history[0].before:q.answers;entryQuestionAudit.innerHTML='<header class="v1-audit-head"><h3>稽查轨迹</h3><button data-audit-close aria-label="关闭">×</button></header><p>'+escape(q.title)+'</p><ol class="v1-audit-timeline">'+[...history].reverse().map(h=>`<li><div class="v1-audit-time">${escape(new Date(h.time).toLocaleString('zh-CN'))}</div><b>修改答案</b><div>修改人：${escape(h.actor||'个案姓名')}</div><div>修改前：${escape(answerText(h.before))}</div><div>修改后：${escape(answerText(h.after))}</div><div>变更原因：${escape(h.reason)}</div></li>`).join('')+'<li><div class="v1-audit-time">2025-11-10 17:08:13</div><b>原始提交</b><div>答案：'+escape(answerText(initial))+'</div><div>提交人：个案姓名</div></li></ol>';entryQuestionAudit.querySelector('[data-audit-close]').onclick=()=>entryQuestionAudit.close();window.showQuietDialog(entryQuestionAudit);}
 function editEntryQuestion(index){const file=files.find(f=>f.id===selected),q=file?.questions?.[index];if(!q)return;questionEditor.innerHTML=`<form><header><h3>编辑题目</h3><button type="button" data-close aria-label="关闭">×</button></header><div class="entry-replace-body"><h4>${escape(q.title)}</h4><div class="entry-edit-answers">${q.options.map((o,j)=>`<label><input type="${q.type==='单选'?'radio':'checkbox'}" name="entry-answer" value="${j}" ${q.answers.includes(j)?'checked':''}> ${escape(o)}</label>`).join('')}</div><label class="entry-replace-label" for="entry-question-reason">变更原因 <em>*</em></label><textarea id="entry-question-reason" required maxlength="500" placeholder="请输入变更原因"></textarea><div class="entry-replace-error" role="alert"></div></div><footer><button type="button" data-close>取消</button><button type="submit" class="primary">保存</button></footer></form>`;questionEditor.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>questionEditor.close());questionEditor.querySelector('form').onsubmit=e=>{e.preventDefault();const answers=[...questionEditor.querySelectorAll('input:checked')].map(n=>Number(n.value)),reason=questionEditor.querySelector('textarea').value.trim();if(!answers.length||!reason){questionEditor.querySelector('.entry-replace-error').textContent='请选择答案并填写变更原因';return;}q.history=[...(q.history||[]),{before:[...q.answers],after:answers,reason,actor:'个案姓名',time:new Date().toISOString()}];q.answers=answers;questionEditor.close();render();};window.showQuietDialog(questionEditor);}

 function supplementScope(cycle=activeCycle,name=activeCrf){
   const p=new URLSearchParams(location.search);
   return JSON.stringify([p.get('project')||'CT-2026-001',p.get('id')||'S001',cycle,name]);
 }
 async function supplementStore(scope,action,item){
   const db=await attachmentDB();
   return new Promise((resolve,reject)=>{
     const tx=db.transaction('files',action==='list'?'readonly':'readwrite'),store=tx.objectStore('files');
     const request=action==='list'?store.getAll(IDBKeyRange.bound([scope],[scope,[]])):
       action==='add'?store.put(item,[scope,item.id]):store.delete([scope,item.id]);
     tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error);
   });
 }
 function appendSupplement({id,file}){
   if(!files.some(f=>f.id===id))files.push({id,url:URL.createObjectURL(file),name:file.name,pdf:/\.pdf$/i.test(file.name),supplement:true,state:'补充资料'});
 }
 async function restoreSupplements(){
   const scope=supplementScope();
   try{
     const items=await supplementStore(scope,'list');
     if(scope!==supplementScope()||!items.length)return;
     items.forEach(appendSupplement);render();
   }catch{if(scope===supplementScope())message('无法读取补充资料');}
 }
 async function upload(list){
   if(isFrozen()){message('该 CRF 已冻结，不支持继续上传资料');return;}
   const batch=Array.from(list);picker.value='';
   await materials.process(activeCycle,batch,activeCrf,isSubmitted());
 }
 picker.addEventListener('change',()=>upload(picker.files));
 function referencedCopy(item){const copy={id:'reference-'+(++serial),name:item.name,url:item.url,kind:item.type==='表单'?'form':undefined,state:'已识别',referenced:true,sourcePlanId:item.sourcePlanId,sourceRecordId:item.sourceRecordId,linkedCrfs:item.crfs.map(name=>({cycle:activeCycle,name})),crfCount:item.crfs.length};if(item.questions)copy.questions=item.questions.map(q=>({...q,answers:[...q.answers],history:[]}));return copy;}
 function applyReferences(items){
   let firstCopy=null,filled=false,prefilled={};
   items.forEach(item=>{
     const copy=referencedCopy(item);files.push(copy);firstCopy=firstCopy||copy;
     if(!filled&&item.values){
       const record=window.participantCrfCatalog.read(activeCycle,activeCrf)||{},fieldSources={...(record.fieldSources||{})};
       item.values.forEach((value,index)=>{
         if(!fields[index]||fields[index].value)return;
         fields[index].value=value;prefilled[index]=value;
         const id=legacyKey({id:copy.id});fieldSources[index]={...(fieldSources[index]||{}),id};
       });
       if(Object.keys(prefilled).length){
         const oldPrefill=record.aiPrefillValues&&typeof record.aiPrefillValues==='object'?record.aiPrefillValues:{};
         window.participantCrfCatalog.save(activeCycle,activeCrf,{...record,values:fields.map(field=>field.value),aiPrefillValues:{...oldPrefill,...prefilled},fieldSources});
       }
       origins.clear();(item.origins||[]).forEach(([field,rect])=>origins.set(field,{file:copy.id,rect}));
       if(activeCrf==='CT检查'&&!workspace.querySelector('input[name=lymph]:checked'))workspace.querySelectorAll('input[name=lymph]')[1].checked=true;
       markFilled();filled=true;
     }
   });
   selected=firstCopy?.id||selected;source=null;zoom=1;rotation=0;render();
   if(Object.keys(prefilled).length)window.dispatchEvent(new Event('crf-state-change'));
   message('已引用 '+items.length+' 条数据');
 }
 function applyReference(item){applyReferences([item]);}
 function demo(fillExample=true){if(files.some(f=>f.demo)){select(files.find(f=>f.demo).id);return;}const samples=[{id:'demo-0',linkedCrfs:[{cycle:activeCycle,name:activeCrf},{cycle:0,name:'血常规'}],url:assets+'entry-lab-report.png',crfCount:2,name:'示例报告',state:'已识别',demo:true},{id:'demo-1',linkedCrfs:[{cycle:0,name:'生命体征'},{cycle:1,name:'不良事件'}],kind:'form',crfCount:2,name:'不良反应问卷',state:'已识别',demo:true,sourcePlanId:'survey',sourceRecordId:4,questions:[{title:'1.是否出现不适症状？',type:'单选',options:['选项1','选项2'],answers:[1]},{title:'2.您今天呕吐严重情况如何？',type:'多选',options:['选项1','选项2','选项'],answers:[1,2]}]}];files.push(...samples);const rects=[[11,2,52,5],[10.93,57.8,51.96,4.32],[10.93,67,24,5],[10.93,72,65,7]];['2026/07/20','2.5','1','右肺中叶结节，考虑占位性病变，建议结合临床。'].forEach((v,i)=>{if(fillExample&&!fields[i].value)fields[i].value=v;origins.set(i,{file:samples[0].id,rect:rects[i]});});if(!workspace.querySelector('input[name=lymph]:checked'))workspace.querySelectorAll('input[name=lymph]')[1].checked=true;markFilled();select(samples[0].id);source=1;render();}
 const querySource=window.clinicalQueryDialogs;
 const queryDialogs=querySource.create();
 const queryPicker=document.createElement('section');
 queryPicker.id='entry-query-picker';
 queryPicker.className='entry-query-picker';
 queryPicker.popover='auto';
 queryPicker.setAttribute('role','dialog');
 queryPicker.setAttribute('aria-labelledby','entry-query-picker-title');
 document.body.append(queryPicker);
 let queryPickerAnchor=null;
 let queryPickerRows=[];
 function closeQueryPicker(){
   if(queryPicker.matches(':popover-open'))queryPicker.hidePopover();
 }
 queryPicker.addEventListener('beforetoggle',e=>{
   if(e.newState!=='closed')return;
   queryPickerAnchor?.setAttribute('aria-expanded','false');
   queryPickerAnchor=null;
   queryPickerRows=[];
 });
 function positionQueryPicker(){
   if(!queryPickerAnchor||!queryPicker.matches(':popover-open'))return;
   const rect=queryPickerAnchor.getBoundingClientRect(),width=queryPicker.offsetWidth,height=queryPicker.offsetHeight;
   const area=queryPickerAnchor.closest('.profile-data-fields')?.getBoundingClientRect();
   if(area&&(rect.bottom<=area.top||rect.top>=area.bottom)){closeQueryPicker();return;}
   let top=rect.bottom+6;
   if(top+height>innerHeight-8)top=Math.max(8,rect.top-height-6);
   queryPicker.style.top=top+'px';
   queryPicker.style.left=Math.max(8,Math.min(rect.right-width,innerWidth-width-8))+'px';
 }
 window.addEventListener('resize',positionQueryPicker);
 window.addEventListener('scroll',positionQueryPicker,true);
 function showFieldQuery(row){
   const record=querySource.storedResolution(row);
   if(record)queryDialogs.openHistory(querySource.resolvedQuery(row,record));
   else if(row.state==='resolved')queryDialogs.openHistory(row);
   else queryDialogs.openResolution(row);
 }
 function openQuery(button){
   if(queryPickerAnchor===button){closeQueryPicker();return;}
   closeQueryPicker();
   const entries=window.participantCrfCatalog.queryFields(activeCycle,activeCrf).get(Number(button.dataset.field))||[];
   if(!entries.length)return;
   const ids=new Set(entries.map(query=>query.queryId));
   const handledIds=new Set(entries.filter(query=>query.resolved).map(query=>query.queryId));
   const rows=querySource.getRows().filter(row=>ids.has(row.queryId)).sort((a,b)=>b.issued.localeCompare(a.issued));
   if(rows.length===1){showFieldQuery(rows[0]);return;}
   if(!rows.length)return;
   const groups=[['待处理',rows.filter(row=>!handledIds.has(row.queryId))],['已处理',rows.filter(row=>handledIds.has(row.queryId))]];
   queryPicker.innerHTML='<div id="entry-query-picker-title">字段质疑</div>'+groups.filter(([,group])=>group.length).map(([label,group])=>
     `<section aria-label="${label}"><h4>${label}（${group.length}）</h4>
     <ul>${group.map(row=>`<li><button type="button" data-field-query-choice="${rows.indexOf(row)}" aria-haspopup="dialog">
       <span>${escape(row.description||row.title)}</span>
       <small>发起：${escape(row.issuer)} · ${escape(row.issued)}</small>
     </button></li>`).join('')}</ul></section>`).join('');
   queryPickerRows=rows;
   queryPickerAnchor=button;
   button.setAttribute('aria-expanded','true');
   queryPicker.showPopover({source:button});
   positionQueryPicker();
   queryPicker.querySelector('button')?.focus({preventScroll:true});
 }
 queryPicker.addEventListener('click',e=>{
   const option=e.target.closest('[data-field-query-choice]');
   const row=option&&queryPickerRows[Number(option.dataset.fieldQueryChoice)];
   if(!row)return;
   closeQueryPicker();
   showFieldQuery(row);
 });
 window.addEventListener('participant-query-resolution',()=>{
   closeQueryPicker();
   refreshFieldQueries();
   window.participantCrfCatalog.refreshQueryCounts();
 });
 workspace.addEventListener('click',e=>{const choice=e.target.closest('.entry-source-choice');if(choice){openSourceChoicePopover(+choice.dataset.field);return;}const query=e.target.closest('.entry-field-query');if(query){openQuery(query);return;}const b=e.target.closest('.entry-source');if(!b)return;const origin=origins.get(+b.dataset.field);if(!origin)return;selected=materials.items.has(legacyKey({id:origin.file}))?legacyKey({id:origin.file}):origin.file;source=+b.dataset.field;zoom=1;rotation=0;render();});
 window.addEventListener('storage',event=>{if(event.key?.startsWith(querySource.storagePrefix)){closeQueryPicker();refreshFieldQueries();}});
 panel.addEventListener('click',async e=>{const thumb=e.target.closest('[data-file]');if(thumb){select(thumb.dataset.file);return;}
 const retry=e.target.closest('[data-retry]');if(retry){materials.retry(materials.items.get(retry.dataset.retry));return;}
 if(e.target.closest('[data-action=current-link]')){
   const item=visitFiles().find(f=>f.id===selected);if(!item)return;
   const cycle=activeCycle,name=activeCrf;
   const linking=!materialLinks(item,item.cycle??cycle).includes(name);
   if(!await confirmCurrentLinkChange({linking,fileName:item.name,crfName:name,supplemental:linking&&isSubmitted()}))return;
   if(cycle!==activeCycle||name!==activeCrf||selected!==item.id)return;
   const record=item.managed?item:{...item,id:legacyKey(item),managed:true,published:true,phase:item.phase||'done',cycle,links:materialLinks(item)};
   selected=record.id;
   try{if(!await materials.quickToggleCurrent(record,cycle,name,linking)&&selected===record.id)selected=item.id;}
   catch{if(selected===record.id)selected=item.id;message('关联修改未保存，请重试');}
   if(cycle===activeCycle&&name===activeCrf)render();return;
 }
 if(e.target.closest('[data-action=links]')){
   const item=visitFiles().find(f=>f.id===selected);if(!item)return;
   const record=item.managed?item:{...item,id:legacyKey(item),managed:true,published:true,phase:'done',cycle:activeCycle,links:[...new Set(materialLinks(item))]};
   if(record.links?.length)materials.showLinks(record,e.target.closest('[data-action=links]'),panel.querySelector('.entry-stage'));
   else materials.edit(record,panel.querySelector('.entry-stage'),()=>{selected=record.id;});return;
 }const edit=e.target.closest('[data-edit-question]');if(edit){editEntryQuestion(Number(edit.dataset.editQuestion));return;}const auditButton=e.target.closest('[data-audit-question]');if(auditButton){showEntryQuestionAudit(Number(auditButton.dataset.auditQuestion));return;}const a=e.target.closest('[data-action]')?.dataset.action;if(a==='upload'){if(isFrozen()){message('该 CRF 已冻结，不支持继续上传资料');return;}picker.click();}if(a==='reference')openReferenceDialog();if(a==='demo'){if(activeCrf!=='CT检查'){workspace.querySelector('.data-crf-card[data-crf="CT检查"]')?.click();}if(activeCrf==='CT检查')demo();}if(a==='replace')openReplacement();if(a==='file-audit')showEntryFileAudit();if(a==='delete'){const old=visitFiles().find(f=>f.id===selected);if(!old)return;if(materialLinks(old,old.cycle??activeCycle).length||(!Array.isArray(old.links)&&old.crfCount>0)){message('已关联资料请先解除关联');return;}if(!await confirmMaterialDelete())return;const current=visitFiles().find(file=>file.id===old.id);if(!current)return;if(materialLinks(current,current.cycle??activeCycle).length||(!Array.isArray(current.links)&&current.crfCount>0)){message('资料已关联，无法删除');return;}if(current.managed){try{await materials.remove(current);}catch{message('未能删除资料');return;}if(!current.example)URL.revokeObjectURL(current.url);select(visitFiles()[0]?.id||null);return;}if(current.supplement){const scope=supplementScope();try{await supplementStore(scope,'delete',current);}catch{message('未能删除补充资料');return;}if(scope!==supplementScope())return;}if(!current.demo&&!current.referenced)URL.revokeObjectURL(current.url);files=files.filter(f=>f!==current);for(const [k,v]of origins)if(v.file===current.id)origins.delete(k);select(files[0]?.id||null);}if(a==='previous'||a==='next')stepPreview(a);if(a==='left')rotation-=90;if(a==='right')rotation+=90;if(a==='in')zoom=Math.min(3,zoom+.2);if(a==='out')zoom=Math.max(.4,zoom-.2);fit();});
 panel.addEventListener('dragover',e=>{e.preventDefault();panel.classList.add('is-dragging');});panel.addEventListener('dragleave',()=>panel.classList.remove('is-dragging'));panel.addEventListener('drop',e=>{e.preventDefault();panel.classList.remove('is-dragging');upload(e.dataTransfer.files);});

 const replacement=document.createElement('dialog');replacement.id='entry-file-replacement';replacement.className='entry-replacement';replacement.setAttribute('aria-labelledby','entry-replace-title');
 replacement.innerHTML=`<form><header><h3 id="entry-replace-title">替换文件</h3><button type="button" data-cancel aria-label="关闭">×</button></header><div class="entry-replace-body"><label class="entry-replace-label">上传文件 <em>*</em></label><button type="button" class="entry-replace-drop"><img src="figma-clinical-assets/upload-cloud.png" width="56" height="56" alt=""><strong>点击或拖拽文件到此处上传</strong><span>支持 jpg/png/pdf，单个文件小于 5MB</span></button><input type="file" accept=".jpg,.jpeg,.png,.pdf" hidden><div class="entry-replace-file" aria-live="polite"></div><div class="entry-replace-error" role="alert"></div></div><footer><button type="button" data-cancel>取消</button><button type="submit" class="primary">确认替换</button></footer></form>`;
 document.body.append(replacement);
 const deleteConfirm=document.createElement('dialog');deleteConfirm.className='entry-replacement entry-delete-confirm';deleteConfirm.setAttribute('aria-labelledby','entry-delete-title');
 deleteConfirm.innerHTML='<form method="dialog"><header><h3 id="entry-delete-title">确认删除</h3><button type="submit" value="cancel" aria-label="关闭">×</button></header><div class="entry-delete-copy">确定删除这份未关联资料吗？删除后无法恢复。</div><footer><button type="submit" value="cancel">取消</button><button type="submit" value="delete" class="entry-delete-confirm-button">确认删除</button></footer></form>';
 document.body.append(deleteConfirm);
 function confirmMaterialDelete(){
   deleteConfirm.returnValue='';
   window.showQuietDialog(deleteConfirm);
   return new Promise(resolve=>deleteConfirm.addEventListener('close',()=>resolve(deleteConfirm.returnValue==='delete'),{once:true}));
 }
 const associationConfirm=document.createElement('dialog');associationConfirm.className='entry-replacement entry-delete-confirm';associationConfirm.setAttribute('aria-labelledby','entry-association-confirm-title');associationConfirm.setAttribute('aria-describedby','entry-association-confirm-copy');
 document.body.append(associationConfirm);
 function confirmCurrentLinkChange({linking,fileName,crfName,supplemental}){
   if(associationConfirm.open)return Promise.resolve(false);
   const file='「'+escape(fileName)+'」',crf='「'+escape(crfName)+'」';
   const copy=linking?'确定将'+file+'关联到'+crf+'吗？'+(supplemental?'<br>仅关联资料，不修改表单数据。':''):'确定解除'+file+'与'+crf+'的关联吗？资料本身会保留。';
   associationConfirm.innerHTML='<header><h3 id="entry-association-confirm-title">'+(linking?'确认建立关联':'确认解除关联')+'</h3><button type="button" data-cancel-link aria-label="关闭">×</button></header><div id="entry-association-confirm-copy" class="entry-delete-copy" style="overflow-wrap:anywhere">'+copy+'</div><footer><button type="button" data-cancel-link>取消</button><button type="button" data-confirm-link class="'+(linking?'primary':'entry-delete-confirm-button')+'">'+(linking?'确认关联':'确认解除')+'</button></footer>';
   associationConfirm.returnValue='';
   associationConfirm.querySelectorAll('[data-cancel-link]').forEach(button=>button.onclick=()=>associationConfirm.close('cancel'));
   associationConfirm.querySelector('[data-confirm-link]').onclick=()=>associationConfirm.close('confirm');
   const decision=new Promise(resolve=>associationConfirm.addEventListener('close',()=>resolve(associationConfirm.returnValue==='confirm'),{once:true}));
   window.showQuietDialog(associationConfirm);
   return decision;
 }
 const referenceDialog=document.createElement('dialog');referenceDialog.id='entry-reference-dialog';referenceDialog.className='entry-replacement entry-reference-dialog';referenceDialog.setAttribute('aria-labelledby','entry-reference-title');document.body.append(referenceDialog);
 const referencePreviewDialog=document.createElement('dialog');referencePreviewDialog.id='entry-reference-preview-dialog';referencePreviewDialog.className='entry-reference-preview-dialog';referencePreviewDialog.setAttribute('aria-label','图片预览');document.body.append(referencePreviewDialog);let referenceReturn=null,referencePreviewIndex=0,referenceMode='ai',fieldReference=null;
 const referenceSelections=new Set();
 const referenceCandidates=()=>fieldReference?.items||referenceItems;
 function visibleReferenceIndexes(){return [...referenceDialog.querySelectorAll('[data-reference-preview]')].map(b=>Number(b.dataset.referencePreview));}
 function updateReferenceSelectionState(){
   referenceDialog.querySelectorAll('.entry-reference-card').forEach(card=>{
     const toggle=card.querySelector('[data-reference-toggle]'),isSelected=referenceSelections.has(toggle.dataset.referenceToggle);
     card.classList.toggle('is-selected',isSelected);
     const label=isSelected?'取消选择':fieldReference?'选择':'引用';
     toggle.setAttribute('aria-label',label+' '+card.dataset.materialName);
     toggle.setAttribute('aria-pressed',String(isSelected));
     toggle.title=label;
   });
   const hint=referenceDialog.querySelector('.entry-reference-hint');
   const count=referenceSelections.size;
   hint.textContent=count?(fieldReference?'已选择 '+referenceCandidates()[Number([...referenceSelections][0])].name:'已选择 '+count+' 张，确认后关联'):'请选择资料';
   referenceDialog.querySelector('button[type=submit]').disabled=Boolean(fieldReference)&&!count;
   const previewButton=referencePreviewDialog.querySelector('[data-preview-select]');
   if(previewButton){
     const isSelected=referenceSelections.has(String(referencePreviewIndex));
     previewButton.textContent=isSelected?(fieldReference?'取消选择':'取消关联'):(fieldReference?'选择资料':'确认关联');
     previewButton.classList.toggle('is-selected',isSelected);
   }
 }
 function toggleReferenceSelection(key){
   if(referenceSelections.has(key))referenceSelections.delete(key);
   else{
     if(fieldReference)referenceSelections.clear();
     referenceSelections.add(key);
   }
   updateReferenceSelectionState();
 }
 function dayDistance(a,b){return Math.round(Math.abs(new Date(a+'T00:00:00')-new Date(b+'T00:00:00'))/86400000);}
 function enrollmentDay(){const params=new URLSearchParams(location.search),project=params.get('project'),id=params.get('id');const person=window.clinicalParticipantDirectory?.create()?.participants?.find(person=>person.study===project&&person.id===id);return person?.enrollmentDate||document.querySelector('.profile-person-meta')?.textContent.match(/入组时间[：:]\s*(\d{4}-\d{2}-\d{2})/)?.[1]||'';}
 function aiRecommendation(item){const visit=visitContexts[activeCycle]||visitContexts[0],inside=activeCycle===0?Boolean(enrollmentDay())&&item.date<=enrollmentDay():dayDistance(item.date,visit.target)<=visit.window;const matches=item.crfs.includes(activeCrf)||item.category===crfCategoryMap[activeCrf];return inside&&matches?{level:'matched',label:'符合',reason:'资料与当前 CRF 及访视日期匹配'}:{level:'excluded',label:'不符合要求',reason:'资料不符合当前 CRF 的推荐条件'};}
 function materialThumbnail(item){
   if(item.kind==='form')return `<img class="entry-form-icon" src="${assets}entry-form.svg" alt="">`;
   if(item.pdf)return '<span>PDF</span>';
   return `<img src="${escape(item.url)}" alt="">`;
 }
 function materialPreview(item){
   if(item.kind==='form')return questionnaire(item);
   if(item.pdf)return `<iframe src="${escape(item.url)}" title="${escape(item.name)}"></iframe>`;
   return `<img src="${escape(item.url)}" alt="${escape(item.name)}">`;
 }
 function referenceCard(item,{ai=false}={}){
   const i=referenceCandidates().indexOf(item),recommendation=ai?aiRecommendation(item):null;
   return `<article class="entry-reference-card${ai?' is-ai-card':''}" data-material-name="${escape(item.name)}">
     <button type="button" class="entry-reference-thumb" data-reference-preview="${i}" aria-label="预览${escape(item.name)}">${materialThumbnail(item)}</button>
     <button type="button" class="entry-reference-toggle" data-reference-toggle="${i}"></button>
     ${referenceMode==='visit'?`<span class="entry-reference-name" title="${escape(item.name)}">${escape(item.name)}</span>`:''}
     ${recommendation?`<div class="entry-ai-card-meta"><span>${escape(item.date)} · ${escape(item.category)}</span></div>`:''}
   </article>`;
 }
 function renderManualChoices(){const form=referenceDialog.querySelector('form'),list=referenceDialog.querySelector('.entry-reference-list'),start=form.elements.start.value,end=form.elements.end.value,category=form.elements.category.value;const filtered=referenceItems.filter(item=>(!start||item.date>=start)&&(!end||item.date<=end)&&(!category||item.category===category));if(!filtered.length){list.innerHTML='<div class="entry-reference-empty">暂无匹配数据</div>';return;}const groups=[];filtered.sort((a,b)=>a.date.localeCompare(b.date)||a.category.localeCompare(b.category)).forEach(item=>{const key=item.date+'|'+item.category;let group=groups.find(g=>g.key===key);if(!group){group={key,date:item.date,category:item.category,items:[]};groups.push(group);}group.items.push(item);});list.innerHTML=groups.map(group=>`<section class="entry-reference-group"><h4>${escape(group.date)}【${escape(group.category)}】</h4><div class="entry-reference-grid">${group.items.map(item=>referenceCard(item)).join('')}</div></section>`).join('');}
 function renderAiChoices(){const list=referenceDialog.querySelector('.entry-reference-list'),levels=[['matched','符合'],['uncertain','待确认']];list.innerHTML=levels.map(([level,label])=>{const items=referenceItems.filter(item=>aiRecommendation(item).level===level);if(!items.length)return '';return `<section class="entry-reference-group entry-ai-group">${level==='uncertain'?'':`<div class="entry-ai-group-title"><h4><i class="${level}"></i>${label}<b>${items.length}</b></h4></div>`}<div class="entry-reference-grid entry-ai-grid">${items.map(item=>referenceCard(item,{ai:true})).join('')}</div></section>`;}).join('');}
 function renderReferenceChoices(){
   const filters=referenceDialog.querySelector('.entry-reference-filters'),context=referenceDialog.querySelector('.entry-ai-context');
   filters.hidden=referenceMode!=='manual';context.hidden=referenceMode!=='ai';
   referenceDialog.querySelectorAll('[data-reference-mode]').forEach(button=>{
     const active=button.dataset.referenceMode===referenceMode;
     button.classList.toggle('is-active',active);button.setAttribute('aria-selected',String(active));
   });
   if(referenceMode==='visit'){
     referenceDialog.querySelector('.entry-reference-list').innerHTML=fieldReference.groups.map(([label,items])=>
       `<section class="entry-reference-group"><h4>${label}</h4>${items.length
         ?`<div class="entry-reference-grid">${items.map(item=>referenceCard(item)).join('')}</div>`
         :'<p class="entry-reference-group-empty">暂无资料</p>'}</section>`).join('');
   }else if(referenceMode==='ai')renderAiChoices();
   else renderManualChoices();
   updateReferenceSelectionState();
 }
 function renderReferencePreview(index){
   const item=referenceCandidates()[index],indexes=visibleReferenceIndexes(),pos=indexes.indexOf(index);
   if(!item)return;
   referencePreviewIndex=index;
   const detail=referenceMode==='visit'?item.name:`${item.date}【${item.category}】${referenceMode==='ai'?' · '+aiRecommendation(item).reason:''}`;
   referencePreviewDialog.innerHTML=`<form method="dialog"><button type="button" class="entry-reference-preview-close" data-preview-close aria-label="关闭">×</button>
     <div class="entry-reference-preview-stage">${materialPreview(item)}</div>
     <footer><div class="entry-reference-preview-tools"><button type="button" data-preview-prev aria-label="上一张" ${pos<=0?'disabled':''}>‹</button><span>第 ${pos+1} / ${indexes.length} 张</span>
     <button type="button" data-preview-next aria-label="下一张" ${pos<0||pos>=indexes.length-1?'disabled':''}>›</button><i></i><span class="entry-reference-preview-meta">${escape(detail)}</span></div>
     <button type="button" data-preview-select></button></footer></form>`;
   if(!referencePreviewDialog.open)window.showQuietDialog(referencePreviewDialog);
   updateReferenceSelectionState();
 }
 function openReferenceDialog(options=null){
   if(referenceDialog.open)return;
   fieldReference=options;
   referenceReturn=options?.trigger||panel.querySelector('[data-action="reference"]');
   referenceMode=options?.groups?'visit':'ai';
   referenceSelections.clear();
   const visit=visitContexts[activeCycle]||visitContexts[0];referenceDialog.innerHTML=`<form><header><div class="entry-reference-heading"><h3 id="entry-reference-title">${options?.title||'关联数据'}</h3><p>当前选中访视：${escape(visit.label)}</p></div><button type="button" data-reference-close aria-label="关闭">×</button></header><div class="entry-reference-tabs" ${options?.groups?'hidden':''} role="tablist" aria-label="关联方式"><button type="button" role="tab" data-reference-mode="ai">推荐资料</button><button type="button" role="tab" data-reference-mode="manual">全部已有资料</button></div><div class="entry-ai-context"><span class="entry-ai-mark">AI</span><div><strong>${escape(visit.label)} · ${activeCycle===0?'入组日期 '+escape(enrollmentDay()||'未记录'):'目标日期 '+escape(visit.target)}</strong><p>${activeCycle===0?'展示截至入组日上传的资料（含当天）':'展示当前访视时间窗内上传的资料'}</p></div></div><div class="entry-reference-filters" hidden><label>时间段<input type="date" name="start" aria-label="开始日期"></label><span>至</span><label><input type="date" name="end" aria-label="结束日期"></label><label>图片分类<select name="category"><option value="">全部</option>${referenceCategories.map(c=>`<option value="${escape(c)}">${escape(c)}</option>`).join('')}</select></label></div><div class="entry-reference-body"><div class="entry-reference-list"></div></div><footer><span class="entry-reference-hint">请选择资料</span><button type="button" data-reference-close>取消</button><button type="submit" class="primary">${options?'确认选择':'确认关联并解析'}</button></footer></form>`;
   referenceDialog.querySelectorAll('[data-reference-close]').forEach(b=>b.onclick=()=>referenceDialog.close());
   referenceDialog.querySelectorAll('[data-reference-mode]').forEach(b=>b.onclick=()=>{referenceMode=b.dataset.referenceMode;renderReferenceChoices();});
   referenceDialog.querySelector('.entry-reference-filters').addEventListener('input',renderReferenceChoices);
   referenceDialog.querySelector('.entry-reference-list').addEventListener('click',e=>{
     const toggle=e.target.closest('[data-reference-toggle]');
     if(toggle){toggleReferenceSelection(toggle.dataset.referenceToggle);return;}
     const preview=e.target.closest('[data-reference-preview]');
     if(preview)renderReferencePreview(Number(preview.dataset.referencePreview));
   });
   referenceDialog.querySelector('form').onsubmit=e=>{
     e.preventDefault();
     const choices=[...referenceSelections].map(key=>referenceCandidates()[Number(key)]).filter(Boolean);
     if(!choices.length){referenceDialog.querySelector('.entry-reference-hint').textContent='请选择资料';return;}
     if(options)options.onPick(choices[0]);
     else applyReferences(choices);
     referenceDialog.close();
   };
   renderReferenceChoices();window.showQuietDialog(referenceDialog);
 }
 referencePreviewDialog.addEventListener('click',e=>{
   if(e.target.closest('[data-preview-close]')){referencePreviewDialog.close();return;}
   if(e.target.closest('[data-preview-select]')){
     toggleReferenceSelection(String(referencePreviewIndex));
     if(fieldReference)referencePreviewDialog.close();
     return;
   }
   const indexes=visibleReferenceIndexes(),pos=indexes.indexOf(referencePreviewIndex);
   if(e.target.closest('[data-preview-prev]')&&pos>0)renderReferencePreview(indexes[pos-1]);
   if(e.target.closest('[data-preview-next]')&&pos<indexes.length-1)renderReferencePreview(indexes[pos+1]);
 });
 referenceDialog.addEventListener('close',()=>{
   if(referencePreviewDialog.open)referencePreviewDialog.close();
   referenceReturn?.focus();fieldReference=null;
 });
 const replacementForm=replacement.querySelector('form'),replacementSubmit=replacementForm.querySelector('[type="submit"]');
 const replacementPicker=replacement.querySelector('input'),replacementError=replacement.querySelector('.entry-replace-error'),drop=replacement.querySelector('.entry-replace-drop');let replacementFile=null,replacementId=null,returnFocus=null,replacing=false;
 function showEntryFileAudit(){const file=files.find(f=>f.id===selected);if(!file)return;const history=file.history||[];window.showClinicalFileAudit({url:file.url,pdf:file.pdf,submittedAt:file.submittedAt,history:history.map((h,i)=>({time:new Date(h.changedAt).toLocaleString('zh-CN'),actor:h.actor||'个案姓名',reason:h.reason,oldUrl:h.url,oldPdf:h.pdf??/\.pdf$/i.test(h.name),newUrl:h.newUrl||(history[i+1]?.url||file.url),newPdf:h.newPdf??(history[i+1]?/\.pdf$/i.test(history[i+1].name):file.pdf)})).reverse()});}
 function openReplacement(){replacementId=selected;replacementFile=null;returnFocus=panel.querySelector('[data-action="replace"]');replacementPicker.value='';replacementError.textContent='';replacement.querySelector('.entry-replace-file').textContent='';window.showQuietDialog(replacement);}
 function chooseReplacement(list){const f=list[0];replacementFile=null;replacement.querySelector('.entry-replace-file').textContent='';if(!f)return;if(list.length>1){replacementError.textContent='每次只能替换一个文件';return;}if(!/\.(jpe?g|png|pdf)$/i.test(f.name)||!['image/jpeg','image/png','application/pdf',''].includes(f.type)){replacementError.textContent='请上传 JPG、PNG 或 PDF 文件';return;}if(!f.size||f.size>=5*1024*1024){replacementError.textContent='请选择非空且小于 5 MB 的文件';return;}replacementFile=f;replacementError.textContent='';replacement.querySelector('.entry-replace-file').textContent=f.name+' · '+(f.size/1024).toFixed(1)+' KB';}
 drop.addEventListener('click',()=>replacementPicker.click());replacementPicker.addEventListener('change',()=>chooseReplacement(replacementPicker.files));drop.addEventListener('dragover',e=>e.preventDefault());drop.addEventListener('drop',e=>{e.preventDefault();chooseReplacement(e.dataTransfer.files);});replacement.querySelectorAll('[data-cancel]').forEach(b=>b.addEventListener('click',()=>replacement.close()));replacement.addEventListener('close',()=>returnFocus?.focus());
 function applyReplacementFields(original,newId,cycle,name,recognized){
   const catalog=window.participantCrfCatalog;
   const record=catalog.read(cycle,name);
   const legacyId=legacyKey(original);
   const indexes=Array.from({length:name==='CT检查'?fields.length+1:fields.length},(_,i)=>i).filter(i=>{
     if(pendingSourceChoices.has(i))return false;
     const sourceId=record.sourceChoiceSources?.[i]?.fileId??record.fieldSources?.[i]?.id??origins.get(i)?.file;
     return sourceId===original.id||sourceId===legacyId;
   });
   if(!indexes.length)return {filled:0,missing:0};
   const values=fields.map(field=>field.value),radios=lymphInputs.map(input=>input.checked);
   const fieldSources={...record.fieldSources},sourceChoiceSources={...record.sourceChoiceSources};
   const aiPrefillValues={...(record.aiPrefillValues||record.prefillValues)};
   const resolved=new Set([...resolvedSourceChoiceFields,...indexes]);
   let filled=0;
   for(const i of indexes){
     const value=recognized[i];
     delete fieldSources[i];delete sourceChoiceSources[i];delete aiPrefillValues[i];
     if(!value)continue;
     if(i===lymphIndex)radios.splice(0,2,value==='是',value==='否');else values[i]=value;
     sourceChoiceSources[i]={fileId:newId,value};
     aiPrefillValues[i]={fileId:newId,value};
     filled++;
   }
   const remainingMissing=[...draftMissingRequired].filter(i=>i===lymphIndex?!radios.some(Boolean):!values[i]?.trim());
   catalog.save(cycle,name,{...record,values,radios,fieldSources,sourceChoiceSources,
     sourceChoiceResolved:[...resolved],aiPrefillValues,draftMissingRequired:remainingMissing});
   for(const i of indexes){
     if(recognized[i])origins.set(i,{file:newId});else origins.delete(i);
   }
   fields.forEach((field,i)=>field.value=values[i]);
   lymphInputs.forEach((input,i)=>input.checked=radios[i]);
   resolvedSourceChoiceFields=resolved;draftMissingRequired=new Set(remainingMissing);refreshDraftMissing();
   return {filled,missing:indexes.length-filled};
 }
 replacement.addEventListener('cancel',e=>{if(replacing)e.preventDefault();});
 replacementForm.addEventListener('submit',async e=>{
   e.preventDefault();
   if(replacing)return;
   if(!replacementFile){replacementError.textContent='请先上传替换文件';return;}
   const current=visitFiles().find(file=>file.id===replacementId);if(!current)return;
   if(!canReplaceForCurrentCrf(current)){replacementError.textContent='当前 CRF 或资料状态不支持更换';return;}
   const cycle=activeCycle,name=activeCrf,newFile=replacementFile;
   const blocked=[...replacementForm.querySelectorAll('input, button')];
   replacing=true;blocked.forEach(input=>input.disabled=true);
   replacementSubmit.textContent='识别中…';replacementError.textContent='';
   let replaced=false;
   try{
     let text;
     try { text=await window.visitDocumentText(newFile); }
     catch { replacementError.textContent='新文件识别失败，已保留原资料和原值，请重试';return; }
     if(!text?.trim()){replacementError.textContent='未识别到文字，已保留原资料和原值，请更换文件';return;}
     const live=visitFiles().find(file=>file.id===current.id);
     if(cycle!==activeCycle||name!==activeCrf||!canReplaceForCurrentCrf(live)){
       replacementError.textContent='资料关联状态已变化，无法更换';return;
     }
     const item=live.managed?live:{...live,id:legacyKey(live),cycle,links:materialLinks(live,cycle),managed:true};
     const recognized=window.visitReplacementValues(name,text);
     const next=await materials.replaceFile(item,name,newFile,{[name]:recognized});
     if(!next){replacementError.textContent='资料关联状态已变化，无法更换';return;}
     replaced=true;
     const {filled,missing}=applyReplacementFields(live,next.id,cycle,name,recognized);
     const record=window.participantCrfCatalog.read(cycle,name);
     closeSourceChoicePopover();configureSourceChoice(cycle,name,record,amendmentState);
     select(next.id);
     replacement.close();
     panel.querySelector('[data-action="replace"]')?.focus();
     message('文件已替换'+(filled?'，已更新 '+filled+' 个溯源字段':'')+(missing?'，'+missing+' 个字段未匹配，已保留原值':''));
   }catch{
     if(replaced){replacement.close();message('文件已替换，但字段更新未完成，请核对数据');}
     else replacementError.textContent='替换未保存，请重试';
   }finally{
     replacing=false;blocked.forEach(input=>input.disabled=false);replacementSubmit.textContent='确认替换';
   }
 });

 const formActions=workspace.querySelector('.data-form-actions');
 const buttons=formActions.querySelectorAll('button');
 const noEntryButton=document.createElement('button');
 noEntryButton.type='button';
 noEntryButton.textContent='无需录入';
 noEntryButton.hidden=true;
 formActions.prepend(noEntryButton);
 const reopenEntryButton=document.createElement('button');
 reopenEntryButton.type='button';
 reopenEntryButton.textContent='取消无需录入';
 reopenEntryButton.hidden=true;
 formActions.append(reopenEntryButton);
 const noEntryEligibleStates=new Set(['未录入','草稿']);
 const readOnlyStates = new Set(['无需录入','已提交','已SDV','已电子签名','已冻结']);
 const amendableStates = new Set(['已提交','已SDV','已电子签名']);
 let amendmentSession = null;
 const lymphInputs = [...lymphRow.querySelectorAll('input[name=lymph]')];
 lymphInputs.forEach(input=>input.addEventListener('change',()=>{if(!isSubmitted()&&lymphInputs.some(radio=>radio.checked))clearDraftMissing(lymphIndex);}));
 let amendmentState = '';
 const lymphIndex = fields.length;
 function fieldIsEmpty(index){return index===lymphIndex?!lymphInputs.some(input=>input.checked):!fields[index]?.value.trim();}
 function refreshDraftMissing(){
  for(const index of [...draftMissingRequired])if(!fieldIsRequired(index)||!fieldIsEmpty(index))draftMissingRequired.delete(index);
  [...fields.map((field,index)=>[index,field.closest('.data-form-row')]),[lymphIndex,lymphRow]].forEach(([index,row])=>row.classList.toggle('is-draft-required-missing',draftMissingRequired.has(index)));
 }
 function clearDraftMissing(index){
  if(!draftMissingRequired.delete(index))return;
  (index===lymphIndex?lymphRow:fields[index]?.closest('.data-form-row'))?.classList.remove('is-draft-required-missing');
  try{const catalog=window.participantCrfCatalog;const record=catalog.read(activeCycle,activeCrf);catalog.save(activeCycle,activeCrf,{...record,draftMissingRequired:[...draftMissingRequired]});}catch{}
 }
 function fieldIsRequired(index) {
   const row=index===lymphIndex?lymphRow:fields[index].closest('.data-form-row');
   return !!row.querySelector(':scope > label .required, :scope > input:required, :scope > input[aria-required="true"], .data-radio-row input:required');
 }
 function readField(index) {
   return index === lymphIndex ? lymphInputs.findIndex(input=>input.checked) : fields[index].value;
 }
 function restoreField(index,value) {
   if(index === lymphIndex) lymphInputs.forEach((input,i)=>input.checked=i===value);
   else fields[index].value=value;
 }
 // Keep binary attachments out of the CRF JSON so a valid 5 MB file does not exhaust localStorage.
 let sourceDB;
 function attachmentDB(){
   if(!sourceDB)sourceDB=new Promise((resolve,reject)=>{
     const request=indexedDB.open('clinical-field-attachments',1);
     request.onupgradeneeded=()=>request.result.createObjectStore('files');
     request.onsuccess=()=>resolve(request.result);
     request.onerror=()=>{sourceDB=null;reject(request.error);};
   });
   return sourceDB;
 }
 async function sourceBlob(id,file){
   const db=await attachmentDB();
   return new Promise((resolve,reject)=>{
     const tx=db.transaction('files',file===undefined?'readonly':'readwrite'),store=tx.objectStore('files');
     const req=file===undefined?store.get(id):file===null?store.delete(id):store.put(file,id);
     tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
   });
 }
 function attachFieldSource(index,meta,blob){
   if(!files.some(f=>f.id===meta.id)){
     files.push({...meta,url:blob?URL.createObjectURL(blob):meta.url,state:'字段溯源文件',fieldAttachment:true,
       linkedCrfs:[{cycle:activeCycle,name:activeCrf}],crfCount:1});
   }
   origins.set(index,{file:meta.id});
 }
 async function restoreFieldSources({cycle,name}){
   await materials.ready.catch(()=>{});
   if(activeCycle!==cycle||activeCrf!==name)return;
   const record=window.participantCrfCatalog.read(cycle,name);
   if(pendingSourceChoices.size&&sourceChoicePopover.hidden)configureSourceChoice(cycle,name,record,amendmentState);
   for(const [field,meta] of Object.entries(record.sourceChoiceSources||{}))if(materials.items.has(meta.fileId))origins.set(Number(field),{file:meta.fileId,rect:meta.rect});
   for(const [field,meta] of Object.entries(record.fieldSources||{})){
     try{
       const blob=meta.url||meta.kind==='form'||files.some(f=>f.id===meta.id)?null:await sourceBlob(meta.id);
       if(activeCycle!==cycle||activeCrf!==name)return;
       if(window.participantCrfCatalog.read(cycle,name).fieldSources?.[field]?.id!==meta.id)continue;
       if(blob||meta.url||meta.kind==='form'||files.some(f=>f.id===meta.id))attachFieldSource(Number(field),meta,blob);
     }catch{message('无法读取已保存的溯源文件');}
   }
   if(Object.keys(record.fieldSources||{}).length||Object.keys(record.sourceChoiceSources||{}).length)render();
   else refreshSources();
 }
 function amendmentSourcePicker(container,onChange){
   const wrap=document.createElement('div');
   wrap.className='entry-amend-upload';wrap.hidden=true;
   wrap.innerHTML=`<input type="file" accept=".jpg,.jpeg,.png,.pdf" hidden>
     <button type="button" data-pick><span aria-hidden="true">↑</span> 上传文件</button>
     <button type="button" data-visit-source><span aria-hidden="true">▤</span> 选择当前访视资料</button>
     <button type="button" data-external-source><span class="entry-amend-link-icon" aria-hidden="true"></span> 引用全病程资料</button>
     <button type="button" data-thumb hidden></button><small role="alert"></small>`;
   container.append(wrap);
   const input=wrap.querySelector('input'),pick=wrap.querySelector('[data-pick]'),thumb=wrap.querySelector('[data-thumb]'),error=wrap.querySelector('small');
   const visitButton=wrap.querySelector('[data-visit-source]'),externalButton=wrap.querySelector('[data-external-source]');
   let choice,localURL,preview;
   function clear(){
     preview?.close();
     if(localURL)URL.revokeObjectURL(localURL);
     choice=localURL=null;input.value='';thumb.replaceChildren();thumb.hidden=true;error.textContent='';
   }
   function choose(item,sourceType){
     clear();
     if(sourceType==='upload')localURL=URL.createObjectURL(item.file);
     choice={...item,sourceType,url:localURL||item.url};
     thumb.innerHTML=materialThumbnail(choice);
     thumb.title='放大查看：'+item.name;
     thumb.setAttribute('aria-label',thumb.title);
     thumb.hidden=false;onChange();
   }
   pick.onclick=()=>input.click();
   input.onchange=()=>{
     const file=input.files[0];if(!file)return;
     input.value='';
     if(!/\.(jpe?g|png|pdf)$/i.test(file.name)||!['image/jpeg','image/png','application/pdf',''].includes(file.type)||file.size>=5*1024*1024||!file.size){
       error.textContent='请选择小于 5 MB 的 JPG、PNG 或 PDF 文件';return;
     }
     choose({file,name:file.name,pdf:/\.pdf$/i.test(file.name)},'upload');
   };
   visitButton.onclick=()=>{
     const groups=[
       ['未关联',materials.pending(activeCycle)],
       ['其他已关联',materials.otherLinked(activeCycle,activeCrf)]
     ];
     openReferenceDialog({trigger:visitButton,title:'选择当前访视资料',groups,items:groups.flatMap(([,items])=>items),
       onPick:item=>{if(wrap.isConnected)choose(item,'visit');}});
   };
   externalButton.onclick=()=>openReferenceDialog({trigger:externalButton,
     onPick:item=>{if(wrap.isConnected)choose(item,'external');}});
   thumb.onclick=()=>{
     if(!choice)return;
     preview=document.createElement('dialog');preview.className='entry-amend-preview';preview.setAttribute('aria-label','源资料预览');
     preview.innerHTML=`<header><strong>${escape(choice.name)}</strong><button type="button" aria-label="关闭预览">×</button></header>${materialPreview(choice)}`;
     document.body.append(preview);
     const dialog=preview;
     dialog.querySelector('button').onclick=()=>dialog.close();
     dialog.addEventListener('close',()=>{dialog.remove();if(preview===dialog)preview=null;},{once:true});
     window.showQuietDialog(dialog);
   };
   return {get choice(){return choice;},toggle(yes){if(!yes&&!wrap.hidden)clear();wrap.hidden=!yes;},clear};
 }
 const amendmentPanel=document.createElement('div');
 amendmentPanel.className='entry-amendment';
 amendmentPanel.hidden=true;
 const amendmentGroup=(key,label,options)=>
   '<div class="entry-amend-group" role="radiogroup" aria-required="true" aria-labelledby="entry-amend-'+key+'">'+
   '<span class="entry-amend-label" id="entry-amend-'+key+'">'+label+'</span>'+
   '<div class="entry-amend-options">'+options.map(option=>
     '<label><input type="radio" name="amend-'+key+'" value="'+option+'"> '+option+'</label>').join('')+'</div></div>';
 amendmentPanel.innerHTML='<span class="entry-amend-count" data-amend-count></span><div class="entry-amend-actions"><button type="button" data-cancel>取消</button><button type="button" class="primary" data-open-save>保存修改</button></div>';
 const amendmentForm=workspace.querySelector('.data-form-panel');
 amendmentForm.append(amendmentPanel);
 const noEntryDialog=document.createElement('dialog');
 noEntryDialog.className='entry-amend-confirm entry-no-entry';
 noEntryDialog.setAttribute('aria-labelledby','entry-no-entry-title');
 noEntryDialog.setAttribute('aria-describedby','entry-no-entry-copy');
 noEntryDialog.innerHTML=`
   <header><h3 id="entry-no-entry-title">确认无需录入</h3><button type="button" data-no-entry-close aria-label="关闭">×</button></header>
   <div class="entry-amend-confirm-body">
     <p id="entry-no-entry-copy"></p>
     <label for="entry-no-entry-reason">原因</label>
     <textarea id="entry-no-entry-reason" rows="3" placeholder="请输入无需录入的原因" required></textarea>
     <p class="entry-amend-error" data-no-entry-error role="alert"></p>
   </div>
   <footer><button type="button" data-no-entry-close>取消</button><button type="button" class="primary" data-no-entry-confirm disabled>确认</button></footer>`;
 document.body.append(noEntryDialog);
 const noEntryReason=noEntryDialog.querySelector('textarea');
 const noEntryConfirm=noEntryDialog.querySelector('[data-no-entry-confirm]');
 const noEntryError=noEntryDialog.querySelector('[data-no-entry-error]');
 let noEntryTarget;
 function withoutCrfValues(record){
   const cleared={...record,values:[],radios:[],draftMissingRequired:[]};
   for(const key of ['fieldSources','sourceChoiceSources','sourceChoiceResolved','aiPrefillValues','prefillValues'])delete cleared[key];
   return cleared;
 }
 noEntryButton.onclick=()=>{
   const catalog=window.participantCrfCatalog;
   if(!noEntryEligibleStates.has(catalog.displayState(catalog.read(activeCycle,activeCrf))))return;
   noEntryTarget={cycle:activeCycle,name:activeCrf};
   noEntryDialog.querySelector('#entry-no-entry-copy').textContent='确定将「'+activeCrf+'」标记为无需录入吗？确认后将清空表单中的数据。';
   noEntryReason.value='';
   noEntryError.textContent='';
   noEntryConfirm.disabled=true;
   window.showQuietDialog(noEntryDialog);
 };
 noEntryDialog.querySelectorAll('[data-no-entry-close]').forEach(button=>{button.onclick=()=>noEntryDialog.close();});
 noEntryReason.addEventListener('input',()=>{
   noEntryConfirm.disabled=!noEntryReason.value.trim();
   noEntryError.textContent='';
 });
 noEntryConfirm.onclick=()=>{
   const reason=noEntryReason.value.trim();
   const {cycle,name}=noEntryTarget;
   const catalog=window.participantCrfCatalog;
   const record=catalog.read(cycle,name);
   if(!reason)return;
   if(cycle!==activeCycle||name!==activeCrf||!noEntryEligibleStates.has(catalog.displayState(record))){
     noEntryError.textContent='当前 CRF 已变更，请关闭后重试';
     return;
   }
   const updatedAt=new Date().toISOString();
   try{
     catalog.save(cycle,name,{...withoutCrfValues(record),state:'无需录入',noEntryReason:reason,updatedAt,
       history:[...(record.history||[]),{action:'标记无需录入',reason,at:updatedAt,operator:'当前个案'}]});
   }catch{noEntryError.textContent='未能保存，请重试';return;}
   noEntryDialog.close();
   window.dispatchEvent(new Event('crf-state-change'));
   message('已标记为无需录入');
 };
 reopenEntryButton.onclick=()=>{
   const catalog=window.participantCrfCatalog;
   const record=catalog.read(activeCycle,activeCrf);
   if(catalog.displayState(record)!=='无需录入')return;
   const updated={...withoutCrfValues(record),state:'未录入',updatedAt:new Date().toISOString()};
   delete updated.noEntryReason;
   updated.history=[...(record.history||[]),{action:'取消无需录入',at:updated.updatedAt,operator:'当前个案'}];
   try{catalog.save(activeCycle,activeCrf,updated);}
   catch{message('未能取消无需录入，请重试');return;}
   window.dispatchEvent(new Event('crf-state-change'));
   message('已恢复为未录入');
 };
 const amendmentCancel=amendmentPanel.querySelector('[data-cancel]');
 const openAmendmentSave=amendmentPanel.querySelector('[data-open-save]');
 const amendmentDialog=document.createElement('dialog');
 amendmentDialog.className='entry-amend-confirm';
 amendmentDialog.setAttribute('aria-labelledby','entry-amend-confirm-title');
 amendmentDialog.innerHTML='<header><h3 id="entry-amend-confirm-title">确认修改</h3><button type="button" data-close aria-label="返回修改">×</button></header><div class="entry-amend-confirm-body"><div class="entry-amend-fields"><span class="entry-amend-label">变更字段</span><div class="entry-amend-field-names" data-changed-fields></div></div><div class="entry-amend-group" aria-required="true"><label class="entry-amend-label" for="entry-amend-reason">修改原因</label><select id="entry-amend-reason" name="amend-reason" required><option value="">请选择修改原因</option><option value="补充录入">补充录入</option><option value="录入错误">录入错误</option><option value="质疑修改">质疑修改</option></select></div><div class="entry-amend-source">'+amendmentGroup('source','是否变更源数据',['是','否'])+'</div><p class="entry-amend-error" data-amend-error role="alert"></p></div><footer><button type="button" data-return>返回修改</button><button type="button" class="primary" data-confirm-save disabled>确认保存</button></footer>';
 document.body.append(amendmentDialog);
 const amendmentSave=amendmentDialog.querySelector('[data-confirm-save]');
 const amendmentError=amendmentDialog.querySelector('[data-amend-error]');
 const sourcePicker=amendmentSourcePicker(amendmentDialog.querySelector('.entry-amend-source'),updateAmendment);
 const amendmentValue=key=>key==='reason'
   ? amendmentDialog.querySelector('[name="amend-reason"]').value
   : amendmentDialog.querySelector('[name="amend-'+key+'"]:checked')?.value;
 const amendmentLabel=index=>index===lymphIndex?'是否伴淋巴结肿大':labels[index];

 function amendmentTargets(){
   if(!amendmentSession)return [];
   const {original}=amendmentSession;
   return [...original.keys()].filter(index=>original[index]!==readField(index));
 }
 function renderAmendmentReview(){
   const changes=amendmentTargets();
   amendmentDialog.querySelector('[data-changed-fields]').textContent=changes.map(amendmentLabel).join('、');
 }
 function updateAmendment(){
   const targets=amendmentTargets();
   const changingSource=amendmentValue('source')==='是';
   sourcePicker.toggle(changingSource);
   const incomplete=targets.some(index=>fieldIsRequired(index)&&fieldIsEmpty(index));
   const saving=Boolean(amendmentSession?.saving);
   amendmentCancel.disabled=saving||!amendmentSession;
   amendmentPanel.hidden=!isSubmitted()||!targets.length;
   amendmentPanel.querySelector('[data-amend-count]').textContent=targets.length?'已修改 '+targets.length+' 个字段':'';
   amendmentDialog.querySelectorAll('button:not([data-confirm-save]),input,select').forEach(control=>control.disabled=saving);
   amendmentSave.textContent=saving?'保存中…':'确认保存';
   amendmentSave.disabled=saving||!targets.length||incomplete||!amendmentValue('reason')||
     !amendmentValue('source')||(changingSource&&!sourcePicker.choice);

 }
 function resetAmendmentOptions(){
   amendmentDialog.querySelectorAll('input[type=radio]').forEach(input=>input.checked=false);
   amendmentDialog.querySelector('[name="amend-reason"]').value='';
   amendmentError.textContent='';
   sourcePicker.clear();
 }
 function discardFieldChanges(revert=true){
   if(revert)amendmentSession?.original.forEach((value,index)=>restoreField(index,value));
   amendmentSession=null;
   fields.forEach(field=>{if(isSubmitted())field.readOnly=true;});
   if(fieldReference&&referenceDialog.open)referenceDialog.close();
   amendmentForm.inert=false;
   if(amendmentDialog.open)amendmentDialog.close();
   resetAmendmentOptions();
   updateAmendment();
 }
 function beginFieldChange(index){
   if(!amendmentSession){
     const original=fields.map((_,i)=>readField(i));
     if(!lymphRow.hidden)original.push(readField(lymphIndex));
     amendmentSession={original,focused:null,saving:false};
   }
   amendmentSession.focused=index;
   updateAmendment();
 }
 async function prepareAmendmentSource(choice){
   const meta={id:'field-'+crypto.randomUUID(),name:choice.name,pdf:Boolean(choice.pdf),sourceType:choice.sourceType,
     referenced:choice.sourceType==='external'||Boolean(choice.referenced),originalId:choice.id,
     sourcePlanId:choice.sourcePlanId,sourceRecordId:choice.sourceRecordId};
   let blob=choice.file;
   if(!blob&&/^(blob|data):/.test(choice.url||'')){
     const response=await fetch(choice.url);
     if(!response.ok)throw new Error('源资料无法读取');
     blob=await response.blob();
   }
   if(blob)await sourceBlob(meta.id,blob);
   else if(choice.kind==='form')Object.assign(meta,{kind:'form',questions:choice.questions});
   else meta.url=choice.url;
   return {meta,blob};
 }
 amendmentDialog.addEventListener('change',updateAmendment);
 amendmentDialog.querySelector('[data-close]').onclick=()=>amendmentDialog.close();
 amendmentDialog.querySelector('[data-return]').onclick=()=>amendmentDialog.close();
 amendmentDialog.addEventListener('cancel',event=>{if(amendmentSession?.saving)event.preventDefault();});
 const amendmentImpactDialog=document.createElement('dialog');
 amendmentImpactDialog.className='entry-amend-confirm entry-amend-impact';
 amendmentImpactDialog.setAttribute('aria-labelledby','entry-amend-impact-title');
 amendmentImpactDialog.innerHTML=`
     <header><h3 id="entry-amend-impact-title">变更确认</h3><button type="button" value="cancel" aria-label="关闭">×</button></header>
     <div class="entry-amend-confirm-body">
       <p>保存后，系统将重新计算采样年龄、匹配参考范围，并重新检查相关质疑。检验记录如有变更，原有的 SDV 或电子签名需重新完成。已冻结的记录保留原值，系统仅登记提醒。</p>
       <section aria-labelledby="entry-amend-impact-updates">
         <h4 id="entry-amend-impact-updates">将更新年龄、范围或清空失效编号，受影响 1 条。</h4>
         <div class="entry-amend-impact-table">
           <table aria-labelledby="entry-amend-impact-updates">
             <thead><tr><th scope="col">中心</th><th scope="col">试验参与者</th><th scope="col">访视</th><th scope="col">表单</th><th scope="col">序号</th><th scope="col">变更字段</th></tr></thead>
             <tbody><tr><td>01</td><td>001</td><td>SCR</td><td>血常规</td><td>1</td><td>自动计算年龄</td></tr></tbody>
           </table>
         </div>
       </section>
       <section aria-labelledby="entry-amend-impact-frozen">
         <h4 id="entry-amend-impact-frozen">已冻结，只登记提醒，受影响 0 条。</h4>
         <p class="entry-amend-impact-empty">无</p>
       </section>
     </div>
     <footer><button type="button" value="discard">放弃修改</button><button type="button" value="save" class="primary">确认更新</button></footer>`;
 document.body.append(amendmentImpactDialog);
 amendmentImpactDialog.querySelectorAll('button').forEach(button=>{
   button.onclick=()=>amendmentImpactDialog.close(button.value);
 });
 amendmentImpactDialog.addEventListener('close',()=>{
   if(!amendmentTargets().length)return;
   if(amendmentImpactDialog.returnValue==='discard'){
     discardFieldChanges();
     return;
   }
   window.showQuietDialog(amendmentDialog);
   if(amendmentImpactDialog.returnValue==='save')saveAmendment();
   else amendmentSave.focus();
 });
 openAmendmentSave.onclick=()=>{
   const targets=amendmentTargets();
   if(!targets.length)return;
   const missing=targets.filter(index=>fieldIsRequired(index)&&fieldIsEmpty(index));
   amendmentError.textContent=missing.length?'请返回修改并填写必填项：'+missing.map(amendmentLabel).join('、'):'';
   renderAmendmentReview();updateAmendment();window.showQuietDialog(amendmentDialog);
 };
 const discardDialog=document.createElement('dialog');
 discardDialog.className='entry-amend-discard';
 discardDialog.innerHTML='<header><h3>放弃修改</h3><button type="button" data-discard-cancel aria-label="取消">×</button></header><div class="entry-amend-discard-copy">当前表单有未保存修改，确定放弃吗？</div><footer><button type="button" data-discard-cancel>继续修改</button><button type="button" data-discard-confirm>放弃修改</button></footer>';
 document.body.append(discardDialog);
 let pendingCrfLeave=null;
 function confirmDiscard(leave){
   pendingCrfLeave=leave;window.showQuietDialog(discardDialog);
 }
 discardDialog.querySelectorAll('[data-discard-cancel]').forEach(button=>button.addEventListener('click',()=>{pendingCrfLeave=null;discardDialog.close();}));
 discardDialog.querySelector('[data-discard-confirm]').addEventListener('click',()=>{
   const leave=pendingCrfLeave;pendingCrfLeave=null;discardDialog.close();discardFieldChanges();leave?.();
 });
 discardDialog.addEventListener('cancel',()=>{pendingCrfLeave=null;});
 amendmentCancel.onclick=()=>discardFieldChanges();
 window.requestCrfSelection=(target,leave)=>{
   if(target.cycle===activeCycle&&target.name===activeCrf){leave();return true;}
   if(amendmentSession?.saving)return false;
   if(amendmentTargets().length){confirmDiscard(leave);return false;}
   leave();return true;
 };
 amendmentSave.onclick=()=>{
   if(amendmentSave.disabled)return;
   const scope=new URLSearchParams(location.search);
   // Fixed preview of an impact assessment for the screening-vitals demo.
   if(scope.get('project')==='CT-2026-001'&&(scope.get('id')||'S001')==='S001'&&
      activeCycle===0&&activeCrf==='生命体征'&&amendmentTargets().includes(1)){
     amendmentImpactDialog.returnValue='';
     amendmentDialog.close();
     window.showQuietDialog(amendmentImpactDialog);
     return;
   }
   saveAmendment();
 };
 async function saveAmendment(){
   if(amendmentSave.disabled)return;
   const session=amendmentSession,cycle=activeCycle,name=activeCrf;
   const catalog=window.participantCrfCatalog;
   const changes=amendmentTargets().map(index=>({index,value:readField(index),before:session.original[index],field:amendmentLabel(index)}));
   const reason=amendmentValue('reason');
   const choice=amendmentValue('source')==='是'?sourcePicker.choice:null;
   amendmentError.textContent='';
   session.saving=true;
   amendmentForm.inert=true;
   updateAmendment();
   let attachment,saved=false;
   try{
     if(choice){
       try{attachment=await prepareAmendmentSource(choice);}
       catch{if(amendmentSession===session)amendmentError.textContent='未能保存源资料，请重试';return;}
     }
     if(amendmentSession!==session||cycle!==activeCycle||name!==activeCrf)return;
     const record=catalog.read(cycle,name);
     if(!amendableStates.has(catalog.displayState(record))){amendmentError.textContent='当前 CRF 状态已变更，无法保存修改';return;}
     const updated={...record,values:[...(record.values||[])],history:[...(record.history||[])],updatedAt:new Date().toISOString()};
     const previousSources=new Set();
     const meta=attachment?.meta;
     if(meta){
       updated.fieldSources={...record.fieldSources};
       updated.sourceChoiceSources={...record.sourceChoiceSources};
     }
     for(const {index,value,before,field} of changes){
       if(index===lymphIndex)updated.radios=lymphInputs.map((_,i)=>i===value);
       else updated.values[index]=value;
       const previousSource=record.fieldSources?.[index]?.id||record.sourceChoiceSources?.[index]?.fileId||origins.get(index)?.file;
       if(meta){
         previousSources.add(previousSource);
         updated.fieldSources[index]=meta;
         delete updated.sourceChoiceSources[index];
       }
       updated.history.push({action:'修改字段',field,before,after:value,reason,sourceChanged:Boolean(meta),
         ...(meta?{previousSource,newSource:meta.id}:{}),at:updated.updatedAt,operator:'当前个案'});
     }
     try{catalog.save(cycle,name,updated);}
     catch{amendmentError.textContent='未能保存修改，请重试';return;}
     saved=true;
     if(meta){
       const remainingSources=new Set(Object.values(updated.fieldSources).map(item=>item.id));
       files=files.filter(file=>{
         if(!file.fieldAttachment||!previousSources.has(file.id)||remainingSources.has(file.id))return true;
         if(file.url?.startsWith('blob:'))URL.revokeObjectURL(file.url);
         return false;
       });
       changes.forEach(({index})=>attachFieldSource(index,meta,attachment.blob));
       select(meta.id);
     }
     discardFieldChanges(false);
     message('已保存 '+changes.length+' 个字段的修改');
   }finally{
     if(amendmentSession===session){
       session.saving=false;
       amendmentForm.inert=false;
       updateAmendment();
     }
     if(!saved&&attachment?.blob)sourceBlob(attachment.meta.id,null).catch(()=>{});
   }
 }
 fields.forEach((field,index)=>{
   field.addEventListener('focus',()=>{
     if(!isSubmitted()||amendmentSession?.saving)return;
     field.readOnly=false;
     beginFieldChange(index);
   });
   field.addEventListener('input',()=>{if(isSubmitted())updateAmendment();});
   field.addEventListener('blur',()=>{
     if(!isSubmitted())return;
     field.readOnly=true;
     if(!amendmentSession)return;
     updateAmendment();
   });
 });
 lymphInputs.forEach(input=>{
   input.addEventListener('focus',()=>{if(isSubmitted())beginFieldChange(lymphIndex);});
   input.addEventListener('change',()=>{if(isSubmitted())updateAmendment();});
 });
 lymphRow.addEventListener('pointerdown',event=>{
   if(isSubmitted()&&event.target.closest('.data-radio-row'))beginFieldChange(lymphIndex);
 });
 function setReadOnlyState(state) {
  amendmentState=state;
  const exempt=state==='无需录入';
  if(exempt){
    fields.forEach(field=>{field.value='';});
    lymphInputs.forEach(input=>{input.checked=false;});
    origins.clear();
    draftMissingRequired.clear();
    refreshDraftMissing();
  }
  panel.hidden=exempt;
  panel.parentElement.classList.toggle('is-entry-exempt',exempt);
  workspace.classList.toggle('is-amendable-crf',amendableStates.has(state));
  const readOnly = readOnlyStates.has(state);
  fields.forEach(field => { field.readOnly = readOnly; });
  workspace.querySelectorAll('input[name=lymph]').forEach(input => { input.disabled = readOnly && !amendableStates.has(state); });
  formActions.hidden = readOnly && !exempt;
  buttons.forEach(button=>{button.hidden=readOnly;});
  noEntryButton.hidden = !noEntryEligibleStates.has(state);
  reopenEntryButton.hidden = !exempt;
  workspace.classList.toggle('is-readonly-crf', readOnly);
  workspace.classList.toggle('is-frozen-crf', state === '已冻结');
  status.classList.toggle('is-committed', ['已提交','已SDV','已电子签名'].includes(state));
  status.classList.toggle('is-frozen', state === '已冻结');
  updateSourceChoiceControls();
  updateAmendment();
 }
 function saveCrfRecord(record,action){
  const catalog=window.participantCrfCatalog;
  const previous=catalog.read(activeCycle,activeCrf);
  const updatedAt=new Date().toISOString();
  const history=[...(previous.history||[]),{action,at:new Date().toLocaleString('sv-SE'),operator:'当前个案'}];
  catalog.save(activeCycle,activeCrf,{...previous,...record,updatedAt,history});
 }
 function saveDraft(){
  if(workspace.classList.contains('is-readonly-crf'))return false;
  try{
   draftMissingRequired=new Set([...fields.map((_,i)=>i),lymphIndex].filter(index=>fieldIsRequired(index)&&fieldIsEmpty(index)));
   saveCrfRecord({state:'草稿',values:fields.map(f=>f.value),radios:[...workspace.querySelectorAll('input[name=lymph]')].map(r=>r.checked),draftMissingRequired:[...draftMissingRequired]},'保存草稿');
   refreshDraftMissing();status.textContent='草稿';status.classList.remove('is-filled');setReadOnlyState('草稿');buttons[1].dataset.phase='submit';buttons[1].textContent='提交数据';
   window.dispatchEvent(new Event('crf-state-change'));message('草稿已保存在当前浏览器');return true;
  }catch{message('当前浏览器无法保存草稿');return false;}
 }
 buttons[0].addEventListener('click',saveDraft);
 buttons[1].textContent='提交数据';
 buttons[1].addEventListener('click',()=>{
  if (workspace.classList.contains('is-readonly-crf')) return;
  const missing=fields.find(f=>!f.value.trim());if(missing){missing.focus();message('请填写完整的必填字段');return;}
  if(activeCrf==='CT检查'&&!workspace.querySelector('input[name=lymph]:checked')){message('请选择是否伴淋巴结肿大');return;}
  draftMissingRequired.clear();refreshDraftMissing();
  const record={values:fields.map(f=>f.value),radios:[...workspace.querySelectorAll('input[name=lymph]')].map(r=>r.checked),state:'已提交',draftMissingRequired:[]};
  try{saveCrfRecord(record,'提交数据');}catch{message('当前浏览器无法保存提交结果');return;}
  status.textContent='已提交';status.classList.remove('is-filled');setReadOnlyState('已提交');window.dispatchEvent(new Event('crf-state-change'));message('数据已提交');
 });
 fields.forEach(f=>f.addEventListener('input',()=>{buttons[1].dataset.phase='submit';buttons[1].textContent='提交数据';}));

 const initial=document.querySelector('.data-crf-card[aria-selected="true"]');if(initial){const detail={cycle:Number(initial.dataset.dataVisit),name:initial.dataset.crf};selectCrf(detail);window.dispatchEvent(new CustomEvent('journey-v2-clinical-crf-select',{detail}));}
 render();
})();
