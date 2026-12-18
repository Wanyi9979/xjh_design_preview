/* Visit-scoped attachment processing. Unpublished batches never appear in a CRF rail. */
window.createVisitMaterials=function({catalog,context,changed,associateExisting,currentValues,clearCurrentPrefillFields,escape}){
  const params=new URLSearchParams(location.search);
  const scope=JSON.stringify([params.get('project')||'CT-2026-001',params.get('id')||'S001']);
  const items=new Map(),jobs=new Map(),batchResults=new Map(),chooser=document.createElement('input');
  chooser.type='file';chooser.accept='.jpg,.jpeg,.png,.pdf';chooser.multiple=true;chooser.hidden=true;document.body.append(chooser);
  let receiveFiles;
  function chooseFiles(callback){
    receiveFiles=callback;
    chooser.click();
  }
  chooser.onchange=()=>{
    const files=[...chooser.files];
    chooser.value='';
    if(files.length)receiveFiles?.(files);
  };
  const toast=document.createElement('div');toast.className='vm-toast';toast.setAttribute('role','status');toast.hidden=true;document.body.append(toast);
  let timer;function notify(text){clearTimeout(timer);toast.textContent=text;toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,5200);}
  const names=c=>catalog.visits[c][1].map(r=>r[0]);
  function canBatchUpload(c){
    return names(c).some(name=>['未录入','草稿'].includes(catalog.displayState(catalog.read(c,name))));
  }
  const visible=c=>[...items.values()].filter(i=>i.cycle===c&&i.published&&i.phase!=='upload'&&i.phase!=='upload-error');
  function linksFor(item,cycle=item.cycle??context().cycle){
    const available=new Set(names(cycle));
    const linked=Array.isArray(item?.links)
      ?item.links
      :Array.isArray(item?.linkedCrfs)
        ?item.linkedCrfs.filter(link=>link.cycle===cycle).map(link=>link.name)
        :[];
    return [...new Set(linked.filter(name=>available.has(name)))];
  }
  const hasFailed=item=>item.phase==='recognition-error'||item.retryFromFailure===true;
  const pending=c=>visible(c).filter(i=>!i.links.length)
    .sort((a,b)=>Number(hasFailed(b))-Number(hasFailed(a)));

  function exampleReport({visit,participant='S001',form,title,reportNo,date,details,conclusion}){
    const canvas=document.createElement('canvas');
    canvas.width=720;canvas.height=920;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,720,920);
    ctx.strokeStyle='#d9e0e8';ctx.lineWidth=2;ctx.strokeRect(18,18,684,884);
    ctx.fillStyle='#1f4d78';ctx.fillRect(20,20,680,112);
    ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.fillText('第一临床研究中心 · 检查检验报告',44,58);
    ctx.font='18px sans-serif';ctx.fillText('临床研究项目 CT-2026-001',44,96);
    ctx.fillStyle='#24364b';ctx.font='bold 28px sans-serif';ctx.fillText(title,44,184);
    ctx.fillStyle='#526477';ctx.font='17px sans-serif';
    ctx.fillText('受试者编号：'+participant,44,232);ctx.fillText('访视：'+visit,380,232);
    ctx.fillText('对应 CRF：'+form,44,266);ctx.fillText('报告编号：'+reportNo,380,266);
    ctx.fillText('采集日期：'+date+'    科室：临床研究中心',44,300);
    ctx.fillStyle='#e9eef4';ctx.fillRect(42,326,636,2);
    ctx.fillStyle='#334a67';ctx.font='bold 17px sans-serif';
    ctx.fillText('检查项目',50,366);ctx.fillText('结果',300,366);ctx.fillText('单位 / 参考值',454,366);
    ctx.fillStyle='#d5dee8';ctx.fillRect(44,380,632,2);
    details.forEach(([label,value,range],index)=>{
      const y=424+index*62;
      ctx.fillStyle=index%2?'#fff':'#f7f9fb';ctx.fillRect(44,y-32,632,58);
      ctx.fillStyle='#334a67';ctx.font='17px sans-serif';ctx.fillText(label,50,y);
      ctx.fillStyle='#203b58';ctx.font='bold 18px sans-serif';ctx.fillText(value,300,y);
      ctx.fillStyle='#64778b';ctx.font='15px sans-serif';ctx.fillText(range||'详见临床记录',454,y);
      ctx.fillStyle='#e4e9ef';ctx.fillRect(44,y+27,632,1);
    });
    const bottom=450+details.length*62;
    ctx.fillStyle='#334a67';ctx.font='bold 17px sans-serif';ctx.fillText('检查结论',50,bottom);
    ctx.fillStyle='#526477';ctx.font='16px sans-serif';
    const text=conclusion||'结果已记录，建议结合临床情况评估。';
    ctx.fillText(text.slice(0,48),50,bottom+38);
    ctx.fillStyle='#8190a0';ctx.font='14px sans-serif';
    ctx.fillText('报告由演示数据生成，仅用于界面预览',44,858);
    ctx.fillText('检验者：王医生　复核者：李医生',44,882);
    return canvas.toDataURL('image/png');
  }

  // Seed distinct, visit-specific examples for each CRF in the demo participant.
  const showExamples=scope===JSON.stringify(['CT-2026-001','S001']);
  const visitNames=catalog.visits.map(([title])=>title);
  const sampleRows=[
    {cycleName:'筛选',form:'生命体征',name:'筛选期_生命体征测量记录.png',date:'2026-07-15',title:'生命体征测量记录',no:'VS-260715-018',details:[['体温','36.6 ℃','36.0–37.3 ℃'],['脉搏','72 次/分','60–100 次/分'],['血压','118/76 mmHg','收缩压 90–140'],['呼吸频率','16 次/分','12–20 次/分']],conclusion:'生命体征平稳，未见明显异常。'},
    {cycleName:'筛选',form:'血常规',name:'筛选期_血常规检验报告.png',date:'2026-07-15',title:'血常规检验报告',no:'LAB-260715-042',details:[['白细胞计数','6.0 ×10⁹/L','3.5–9.5'],['血红蛋白','125 g/L','115–150'],['血小板计数','210 ×10⁹/L','125–350'],['中性粒细胞比例','61.2 %','40–75']],conclusion:'血常规指标在参考范围内。'},
    {cycleName:'筛选',form:'实验室检查',name:'筛选期_肝肾功能报告.png',date:'2026-07-15',title:'肝肾功能检验报告',no:'LAB-260715-057',phase:'recognizing',details:[['丙氨酸氨基转移酶','22 U/L','7–40'],['天门冬氨酸氨基转移酶','19 U/L','13–35'],['肌酐','68 μmol/L','41–81'],['总胆红素','12.4 μmol/L','3.4–20.5']],conclusion:'肝肾功能指标未见明显异常。'},
    {cycleName:'第1周期第1天',form:'生命体征',name:'C1D1_生命体征复测单.png',date:'2026-07-20',title:'生命体征复测记录',no:'VS-260720-011',details:[['体温','36.8 ℃','36.0–37.3 ℃'],['脉搏','76 次/分','60–100 次/分'],['血压','120/80 mmHg','收缩压 90–140'],['体重','61.4 kg','—']],conclusion:'复测结果稳定，可按方案继续观察。'},
    {cycleName:'第1周期第1天',form:'不良事件',name:'C1D1_不良事件随访记录.png',date:'2026-07-20',title:'不良事件随访记录',no:'AE-260720-003',details:[['事件名称','轻度恶心','—'],['严重程度','1 级（轻度）','CTCAE v5.0'],['发生日期','2026-07-19','—'],['当前转归','已缓解','—']],conclusion:'事件与研究治疗可能相关，继续随访记录。'},
    {cycleName:'第1周期第15天',form:'CT检查',id:'vm-example-2-CT-check-primary',name:'C1D15_胸部CT影像报告.png',date:'2026-08-03',title:'胸部 CT 影像诊断报告',no:'IMG-260803-026',details:[['检查部位','胸部平扫','—'],['靶病灶长径','2.5 cm','较基线测量'],['病灶数量','1 处','右肺中叶'],['纵隔淋巴结','未见明显肿大','短径 < 10 mm']],conclusion:'右肺中叶结节影，建议结合既往影像评估疗效。'},
    {cycleName:'第1周期第15天',form:'CT检查',id:'vm-example-2-CT-check-review',name:'C1D15_影像复核报告.png',date:'2026-08-03',title:'胸部 CT 影像复核报告',no:'IMG-260803-027',details:[['检查部位','胸部平扫','—'],['靶病灶长径','3.0 cm','复核测量值'],['病灶数量','1 处','右肺中叶'],['纵隔淋巴结','未见明显肿大','短径 < 10 mm']],conclusion:'复核测量结果与原报告存在差异，请核对影像后确认。'},
    {cycleName:'第1周期第15天',form:'实验室检查',name:'C1D15_生化检验报告.png',date:'2026-08-03',title:'生化检验报告',no:'LAB-260803-033',details:[['丙氨酸氨基转移酶','24 U/L','7–40'],['肌酐','71 μmol/L','41–81'],['白蛋白','40.2 g/L','35–55'],['钾','4.1 mmol/L','3.5–5.3']],conclusion:'本次生化检查未见具有临床意义的变化。'}
  ];
  if(showExamples)for(const row of sampleRows){
    const cycle=visitNames.findIndex(title=>title.includes(row.cycleName));
    if(cycle<0||!names(cycle).includes(row.form))continue;
    const id=row.id||'vm-example-'+cycle+'-'+row.form.replace(/[^\p{L}\p{N}]/gu,'-');
    const phase=row.phase||'done';
    items.set(id,{id,name:row.name,cycle,links:[row.form],phase,published:true,managed:true,example:true,
      url:exampleReport({...row,visit:visitNames[cycle]})});
  }
  const failureExampleId='vm-example-failure-preview';
  function addFailureExample(){
    const screening=visitNames.findIndex(title=>title.includes('筛选'));
    if(!showExamples||screening<0||pending(screening).some(item=>item.phase==='recognition-error'))return;
    const title='筛选期尿常规检验报告';
    const form='实验室检查';
    items.set(failureExampleId,{
      id:failureExampleId,name:title+'.png',cycle:screening,links:[],
      phase:'recognition-error',published:true,managed:true,example:true,
      url:exampleReport({visit:visitNames[screening],form,title,reportNo:'LAB-260715-061',date:'2026-07-15',details:[['尿蛋白','阴性','阴性'],['尿潜血','阴性','阴性'],['白细胞','1–3 /HPF','0–5 /HPF'],['尿比重','1.018','1.005–1.030']],conclusion:'标本图像质量欠佳，建议核对原始报告。'})
    });
  }

  const database=new Promise((resolve,reject)=>{
    const r=indexedDB.open('clinical-visit-materials',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('materials',{keyPath:'id'}).createIndex('scope','scope');
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
  function hydrate(i){return {...i,history:(i.history||[]).map(h=>({...h,url:h.oldFile?URL.createObjectURL(h.oldFile):h.url})),url:i.file?URL.createObjectURL(i.file):i.url,managed:true,pdf:/\.pdf$/i.test(i.name)};}
  const ready=database.then(db=>new Promise((resolve,reject)=>{
    const r=db.transaction('materials').objectStore('materials').index('scope').getAll(scope);
    r.onsuccess=()=>{r.result.forEach(i=>items.set(i.id,hydrate(i)));resolve();};r.onerror=()=>reject(r.error);
  }));
  async function persist(rows){
    // The failure example resets on refresh, independently of any saved documents.
    const savedRows=rows.filter(item=>item.id!==failureExampleId);
    if(!savedRows.length)return;
    const db=await database;
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('materials','readwrite');
      for(const i of savedRows){const {url,...data}=i;tx.objectStore('materials').put({...data,url:i.file?'':url,scope});}
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
    });
  }
  let materialWrites=Promise.resolve();
  function saveMaterialChange(write){
    const result=materialWrites.then(write);
    materialWrites=result.catch(()=>{});
    return result;
  }
  async function remove(item){
    await ready;
    if(!items.has(item.id))return;
    if(!item.example){
      const db=await database;
      await new Promise((resolve,reject)=>{
        const tx=db.transaction('materials','readwrite');
        tx.objectStore('materials').delete(item.id);
        tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
      });
    }
    items.delete(item.id);
    update(item.cycle);
  }
  function replaceFile(item,name,file,reason,recognizedValues){
    return saveMaterialChange(async()=>{
      await ready;
      const current=items.get(item.id)||item;
      const links=linksFor(current,current.cycle);
      if(!links.includes(name)||!collectingStates.has(associationState(name,current.cycle))||current.phase==='recognizing'||current.kind==='form')return null;
      const remaining=links.filter(link=>link!==name);
      const original=remaining.length?{...current,links:remaining}:null;
      const entry={name:current.name,url:current.file?'':current.url,pdf:Boolean(current.pdf),oldFile:current.file,
        actor:'个案姓名',reason,changedAt:new Date().toISOString()};
      const updated={...current,id:original?'vm-replacement-'+crypto.randomUUID():current.id,links:[name],
        file,name:file.name,pdf:/\.pdf$/i.test(file.name),recognizedValues,demo:false,example:false,
        sourceChoiceRootId:current.sourceChoiceRootId||current.id,
        history:[...(current.history||[]),entry],phase:'done',published:true};
      await persist(original?[original,updated]:[updated]);
      if(original)items.set(original.id,original);
      const replacement=hydrate(updated);
      items.set(replacement.id,replacement);
      update(replacement.cycle);
      return replacement;
    });
  }
  const uploadIcon='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13V3m-4 4 4-4 4 4M3 12v4h14v-4"/></svg>';
  const bubble=document.createElement('div');
  bubble.id='vm-batch-bubble';
  bubble.className='vm-batch-bubble';
  bubble.hidden=true;
  bubble.tabIndex=-1;
  bubble.setAttribute('role','region');
  bubble.setAttribute('aria-label','访视资料操作');
  document.body.append(bubble);
  const linkPopover=document.createElement('section');
  linkPopover.className='vm-link-popover';
  linkPopover.hidden=true;
  linkPopover.setAttribute('role','dialog');
  linkPopover.setAttribute('aria-label','当前关联 CRF');
  document.body.append(linkPopover);
  let linkPopoverItem=null,linkPopoverAnchor=null,linkPopoverAfterEdit=null;
  const associationDialog=document.createElement('dialog');
  associationDialog.className='vm-association-dialog';
  associationDialog.setAttribute('aria-labelledby','vm-association-title');
  document.body.append(associationDialog);
  let openCycle=null,showingResult=false;

  function positionBubble(){
    if(openCycle===null)return;
    const anchor=document.querySelector('.vm-batch[data-batch-cycle="'+openCycle+'"]');
    if(!anchor||!anchor.getClientRects().length){closeBubble();return;}
    const rect=anchor.getBoundingClientRect();
    const treeRect=anchor.closest('#data-cycle-list').getBoundingClientRect();
    if(rect.bottom<treeRect.top||rect.top>treeRect.bottom){closeBubble();return;}
    const width=bubble.offsetWidth;
    const top=Math.max(8,Math.min(rect.top,innerHeight-bubble.offsetHeight-8));
    bubble.style.top=top+'px';
    bubble.style.left=Math.max(8,Math.min(rect.right+8,innerWidth-width-8))+'px';
  }
  function closeBubble(){
    openCycle=null;
    showingResult=false;
    bubble.hidden=true;
    tree();
  }
  function closeLinks(){linkPopover.hidden=true;linkPopoverItem=null;linkPopoverAnchor=null;linkPopoverAfterEdit=null;}
  function positionLinks(){
    if(linkPopover.hidden||!linkPopoverAnchor?.isConnected)return;
    const rect=linkPopoverAnchor.getBoundingClientRect();
    const width=linkPopover.offsetWidth||200;
    linkPopover.style.top=Math.max(8,Math.min(rect.bottom+8,innerHeight-linkPopover.offsetHeight-8))+'px';
    linkPopover.style.left=Math.max(8,Math.min(rect.right-width,innerWidth-width-8))+'px';
  }
  function showLinks(item,anchor,afterEdit){
    if(linkPopoverItem?.id===item.id&&!linkPopover.hidden){closeLinks();return;}
    linkPopoverItem=item;linkPopoverAnchor=anchor;linkPopoverAfterEdit=afterEdit||null;
    const links=linksFor(item);
    linkPopover.innerHTML='<div class="vm-link-popover-head">当前关联CRF：</div><div class="vm-link-popover-list">'+
      links.map(name=>'<button type="button" data-open-crf="'+escape(name)+'">'+escape(name)+'</button>').join('')+
      '</div><button type="button" class="vm-link-edit" data-edit-links>修改关联</button>';
    linkPopover.hidden=false;positionLinks();
  }
  function associationState(name,cycle){return catalog.displayState(catalog.read(cycle,name));}
  const collectingStates=new Set(['未录入','草稿']);
  const submittedStates=new Set(['已提交','已SDV','已电子签名']);
  function canChangeAssociation(state,linked){return collectingStates.has(state)||(!linked&&submittedStates.has(state));}
  function openAssociationEditor(item,afterSave){
    const cycle=item.cycle??context().cycle;
    if(jobs.get(cycle)?.retrying.has(item.id)){notify('资料正在重新处理');return;}
    const crfs=names(cycle);
    const original=linksFor(item,cycle);
    let step='edit',busy=false,selectedNames=[...original];
    function getChanges(){
      const selected=crfs.filter(name=>{
        const linked=original.includes(name);
        return canChangeAssociation(associationState(name,cycle),linked)?selectedNames.includes(name):linked;
      });
      const removed=original.filter(name=>!selected.includes(name));
      const targets=selected.filter(name=>collectingStates.has(associationState(name,cycle)));
      const changedDraft=removed.length>0||targets.some(name=>!original.includes(name));
      const shouldRecognize=Boolean(item.file&&item.kind!=='form'&&targets.length&&changedDraft);
      return {selected,removed,targets,shouldRecognize};
    }
    function renderEditor(){
      associationDialog.classList.toggle('is-confirming',step==='confirm');
      const rows=crfs.map(name=>{
        const state=associationState(name,cycle),linked=original.includes(name),disabled=!canChangeAssociation(state,linked),checked=disabled?linked:selectedNames.includes(name);
        return '<label class="vm-association-row'+(disabled?' is-locked':'')+'"><input type="checkbox" value="'+escape(name)+'" '+(checked?'checked ':'')+(disabled?'disabled ':'')+'><span class="vm-association-name" title="'+escape(name)+'">'+escape(name)+'</span><small>'+escape(state)+'</small></label>';
      }).join('');
      associationDialog.innerHTML='<form><header><h3 id="vm-association-title">修改关联</h3><button type="button" data-association-close aria-label="关闭">×</button></header><div class="vm-association-content">'+
        (step==='confirm'?'<div class="vm-association-confirm-title">确认修改关联？</div><p>'+(getChanges().shouldRecognize?'资料将为未提交的 CRF 重新识别。':'仅更新资料关联。')+'</p>':'<div class="vm-association-list-head"><span>选择关联 CRF</span><span data-association-count></span></div><div class="vm-association-list">'+rows+'</div>')+
        '<p class="vm-association-error" role="alert" hidden></p></div><footer>'+
        (step==='confirm'?'<button type="button" data-association-back>返回修改</button>':'<button type="button" data-association-close>取消</button>')+
        '<button type="submit" class="primary" '+(busy?'disabled':'')+'>'+(busy?'处理中…':step==='confirm'?'确认':'保存')+'</button></footer></form>';
      associationDialog.querySelectorAll('[data-association-close]').forEach(button=>button.onclick=()=>associationDialog.close());
      associationDialog.querySelector('[data-association-back]')?.addEventListener('click',()=>{step='edit';renderEditor();});
      const count=associationDialog.querySelector('[data-association-count]');
      const updateCount=()=>{if(!count)return;const checked=[...associationDialog.querySelectorAll('.vm-association-list input:checked')].length;count.textContent='已选 '+checked+' 项';};
      associationDialog.querySelector('.vm-association-list')?.addEventListener('change',updateCount);updateCount();
      associationDialog.querySelector('form').onsubmit=async event=>{
        event.preventDefault();if(busy)return;
        if(step==='edit'){
          selectedNames=[...associationDialog.querySelectorAll('.vm-association-list input:checked')].map(input=>input.value);
          const {selected}=getChanges();
          if(selected.length===original.length&&selected.every(name=>original.includes(name))){associationDialog.close();notify('关联未发生变化');return;}
          step='confirm';renderEditor();return;
        }
        busy=true;renderEditor();
        const {selected,removed,targets,shouldRecognize}=getChanges();
        try{
          const updated={...item,links:selected,phase:shouldRecognize?'recognizing':item.phase};
          await persist([updated]);Object.assign(item,updated);items.set(item.id,item);
          await detachMatchingPrefill(item,removed,cycle);
          associationDialog.close();closeLinks();
          if(shouldRecognize){
            const fixed=selected.filter(name=>!targets.includes(name));
            process(cycle,[item.file],null,false,{previous:[{...item,cycle,links:fixed}],batch:false,matchNames:targets,preservedLinks:fixed});
          }else{
            afterSave?.(item);
            update(cycle);
          }
          notify('关联已更新'+(shouldRecognize?'，正在重新识别':''));
        }catch{busy=false;step='edit';renderEditor();associationDialog.querySelector('.vm-association-error').textContent='修改未保存，请重试';associationDialog.querySelector('.vm-association-error').hidden=false;}
      };
    }
    renderEditor();window.showQuietDialog(associationDialog);
  }
  async function detachMatchingPrefill(item,removed,cycle=item.cycle){
    if(!removed.length||!catalog.save)return;
    let changed=false;
    for(const name of removed){
      const record=catalog.read(cycle,name)||{},prefill=record.aiPrefillValues||record.prefillValues;
      const fieldSources={...(record.fieldSources||{})};
      let recordChanged=false;
      const liveValues=currentValues?.(cycle,name);
      const values=[...(liveValues||record.values||[])];
      const remaining=prefill?(Array.isArray(prefill)?[...prefill]:{...prefill}):null;
      const clearedFields=new Set();
      if(prefill){
        const pairs=Array.isArray(prefill)?prefill.map((value,index)=>[index,value]):Object.entries(prefill);
        for(const [field,value] of pairs){
          const index=Number(field);
          const expected=value&&typeof value==='object'?(value.value??value.prefillValue):value;
          const sourceId=fieldSources[field]?.id||(value&&typeof value==='object'?(value.fileId||value.sourceId):'');
          if(!Number.isInteger(index)||sourceId&&sourceId!==item.id)continue;
          if(expected!==undefined&&expected!==null&&String(values[index]??'')===String(expected)){
            values[index]='';changed=true;clearedFields.add(String(index));
          }
          if(sourceId===item.id)delete fieldSources[field];
          if(Array.isArray(remaining))delete remaining[index];else delete remaining[field];
          recordChanged=true;
        }
      }
      if(Object.keys(fieldSources).length!==(record.fieldSources||{}).length)recordChanged=true;
      if(recordChanged){
        const next={...record,values},hasRemaining=remaining&&(Array.isArray(remaining)?remaining.some(value=>value!==undefined&&value!==null):Object.values(remaining).some(value=>value!==undefined&&value!==null));
        delete next.aiPrefillValues;delete next.prefillValues;
        if(hasRemaining)next[record.aiPrefillValues?'aiPrefillValues':'prefillValues']=remaining;
        if(Object.keys(fieldSources).length)next.fieldSources=fieldSources;else delete next.fieldSources;
        catalog.save(cycle,name,next);
        if(clearedFields.size)clearCurrentPrefillFields?.(cycle,name,[...clearedFields].map(Number));
      }
    }
    if(changed)window.dispatchEvent(new Event('crf-state-change'));
  }
  function quickToggleCurrent(item,cycle,name,linking){
    return saveMaterialChange(async()=>{
      await ready;
      const stored=items.get(item.id)||item,links=linksFor(stored,cycle),exists=links.includes(name);
      const state=associationState(name,cycle);
      if(linking===exists)return true;
      if(!canChangeAssociation(state,exists)||(stored.phase==='recognizing'&&!submittedStates.has(state))){notify('当前资料或 CRF 状态不支持此关联操作');return false;}
      const updated={...stored,cycle,links:linking?[...links,name]:links.filter(link=>link!==name),published:true,managed:true};
      await persist([updated]);Object.assign(stored,updated);items.set(stored.id,stored);
      if(!linking)await detachMatchingPrefill(stored,[name],cycle);
      update(cycle);
      notify(linking?'已关联到当前 CRF':'已解除与当前 CRF 的关联');
      return true;
    });
  }
  function bubbleContent(c){
    const job=jobs.get(c);
    if(job){
      return '<strong>资料处理中</strong><p aria-live="polite">正在上传 '+job.uploaded+'/'+job.total+
        '<br>AI 识别匹配中 '+job.recognized+'/'+job.total+'</p>';
    }
    const result=batchResults.get(c);
    if(!result||!showingResult)return '<strong>选择资料处理方式</strong><div class="vm-batch-actions vm-batch-choice"><button type="button" data-batch-action="upload">上传资料</button><button type="button" data-batch-action="existing">关联已有资料</button></div>';
    const {linked,unmatched,failures}=result;
    const failed=failures.length;
    const heading=failed?'部分资料处理失败':'资料处理完成';
    const detail=failed||unmatched
      ?'已关联 '+linked+' 份，待关联 '+unmatched+' 份'+(failed?'，失败 '+failed+' 份':'')
      :'本次上传的 '+linked+' 份资料已全部关联';
    const retry=failed?'<button type="button" data-batch-action="retry">重新处理失败资料</button>':'';
    return '<strong><span class="vm-batch-symbol '+(failed?'is-warning':'')+'" aria-hidden="true">'+(failed?'!':'✓')+
      '</span>'+heading+'</strong><p>'+detail+'</p>'+(retry?'<div class="vm-batch-actions">'+retry+'</div>':'');
  }
  function syncBubble(){
    if(openCycle===null)return;
    const markup=bubbleContent(openCycle);
    if(bubble.dataset.markup!==markup){
      bubble.innerHTML=markup;
      bubble.dataset.markup=markup;
    }
    positionBubble();
  }
  function activateBatch(c){
    if(openCycle===c){closeBubble();return;}
    if(jobs.has(c)||batchResults.get(c)?.unread){
      openCycle=c;
      showingResult=jobs.has(c)||Boolean(batchResults.get(c));
      bubble.hidden=false;
      const result=batchResults.get(c);
      if(!jobs.has(c)&&result)result.unread=false;
      tree();
      bubble.focus({preventScroll:true});
      return;
    }
    if(openCycle!==null)closeBubble();
    if(!canBatchUpload(c))return;
    openCycle=c;showingResult=false;bubble.hidden=false;tree();bubble.focus({preventScroll:true});
  }
  document.addEventListener('click',event=>{
    if(openCycle!==null&&!bubble.contains(event.target)&&!event.target.closest('.vm-batch'))closeBubble();
  },true);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!linkPopover.hidden){closeLinks();return;}
    if(event.key!=='Escape'||openCycle===null)return;
    const c=openCycle;
    closeBubble();
    document.querySelector('.vm-batch[data-batch-cycle="'+c+'"]:not([hidden])')?.focus();
  });
  document.addEventListener('click',event=>{
    if(!linkPopover.hidden&&!linkPopover.contains(event.target)&&!event.target.closest('[data-action="links"]'))closeLinks();
  },true);
  linkPopover.addEventListener('click',event=>{
    const open=event.target.closest('[data-open-crf]');
    if(open&&linkPopoverItem){const cycle=linkPopoverItem.cycle,name=open.dataset.openCrf;closeLinks();catalog.open(cycle,name);return;}
    if(event.target.closest('[data-edit-links]')&&linkPopoverItem){const item=linkPopoverItem,afterEdit=linkPopoverAfterEdit;closeLinks();openAssociationEditor(item,afterEdit);}
  });
  window.addEventListener('resize',positionLinks);
  window.addEventListener('scroll',positionLinks,true);
  window.addEventListener('resize',positionBubble);
  window.addEventListener('scroll',positionBubble,true);
  bubble.addEventListener('click',event=>{
    const action=event.target.closest('[data-batch-action]')?.dataset.batchAction;
    if(openCycle===null)return;
    const c=openCycle;
    if(action==='retry')retryBatch(c);
    if(action==='upload'){
      closeBubble();
      if(canBatchUpload(c))chooseFiles(files=>{if(canBatchUpload(c))process(c,files);});
    }
    if(action==='existing'){
      closeBubble();
      associateExisting?.(c);
    }
  });

  function tree(){
    document.querySelectorAll('#data-cycle-list .data-cycle-group').forEach(group=>{
      const card=group.querySelector('[data-data-visit]');if(!card)return;
      const c=+card.dataset.dataVisit,head=group.querySelector('.data-cycle-head');
      let btn=group.querySelector('.vm-batch');
      if(!btn){
        btn=document.createElement('button');btn.type='button';btn.className='vm-batch';
        btn.dataset.batchCycle=c;btn.setAttribute('aria-controls',bubble.id);
        head.after(btn);btn.onclick=()=>activateBatch(c);
      }
      const job=jobs.get(c),result=batchResults.get(c);
      const unread=!!result?.unread;
      const label=job?'查看批量处理进度':unread?'查看批量上传结果':'批量处理资料';
      btn.title=btn.ariaLabel=catalog.visits[c][0]+'：'+label;
      btn.setAttribute('aria-expanded',String(openCycle===c));
      btn.hidden=!job&&!unread&&openCycle!==c&&!canBatchUpload(c);
      const mode=job?'busy':unread?(result.unmatched||result.failures.length?'warning':'success'):'idle';
      if(btn.dataset.mode!==mode){
        btn.dataset.mode=mode;
        btn.innerHTML=job?'<span class="vm-batch-spinner" aria-hidden="true"></span>':
          uploadIcon+(unread?'<span class="vm-batch-dot" aria-hidden="true"></span>':'');
      }
    });
    syncBubble();
  }
  function update(c,rail=true){tree();if(rail&&c===context().cycle)changed();}
  function initRail(){addFailureExample();tree();changed();}
  ready.then(initRail,()=>{
    initRail();
    notify('本机存储不可用，资料无法保存');
  });
  const terms={'生命体征':['体温','收缩压','舒张压','脉搏','血压'],'血常规':['白细胞','血红蛋白','血小板','血细胞','WBC'],'实验室检查':['肝功能','肾功能','肌酐','转氨酶','生化'],'CT检查':['CT报告','计算机断层','CT诊断','CT检查'],'心电图':['心电图','窦性心律','ECG'],'用药记录':['处方','用药','给药'],'不良事件':['不良反应','不良事件'],'体格检查':['体格检查','体格查体']};
  const norm=t=>t.replace(/[\s（）()]/g,'').toUpperCase();
  function match(c,text){const t=norm(text);return names(c).filter(n=>[n,...(terms[n]||[])].some(k=>t.includes(norm(k))));}
  function valid(f){return f&&f.size>0&&f.size<5*1024*1024&&/\.(jpe?g|png|pdf)$/i.test(f.name)&&['','image/jpeg','image/png','application/pdf'].includes(f.type);}
  async function process(c,list,direct=null,supplement=false,{previous=[],batch=!direct,matchNames=null,preservedLinks=[]}={}){
    if(!list.length)return;
    if(!direct&&jobs.has(c)){notify('请等待当前访视的批次完成');return;}
    try{await ready;}catch{return;}
    if(!direct&&jobs.has(c))return;
    const rows=list.map((file,index)=>{
      const old=previous[index];
      return hydrate({
        id:old?.id||'vm-'+crypto.randomUUID(),file,name:file.name,cycle:c,
        links:old?.links??(direct?[direct]:[]),published:false,phase:'upload',supplement,
        retryFromFailure:!!old&&hasFailed(old)
      });
    });
    const oldRows=new Map(previous.filter(Boolean).map(item=>[item.id,item]));
    const job={total:rows.length,uploaded:0,recognized:0,retrying:new Set(oldRows.keys())};
    if(batch)jobs.set(c,job);
    update(c,false);
    for(const i of rows){
      try{
        if(!valid(i.file))throw Error('请选择小于 5 MB 的 JPG、PNG 或 PDF');
        await i.file.arrayBuffer();
        i.phase=supplement?'done':'recognizing';
        if(!batch){
          i.published=true;
          items.set(i.id,i);
          update(c);
        }
      }catch{i.phase='upload-error';}
      job.uploaded++;update(c,false);
    }
    // Recognition runs in a worker; yield before publishing phase changes to the rail.
    await new Promise(resolve=>requestAnimationFrame(resolve));
    for(const [index,item] of rows.entries()){
      if(item.phase==='recognizing'){
        // Keep the visible thumbnail in its processing state until the result is saved.
        try{
          const text=await window.visitDocumentText(item.file);
          const detected=direct?item.links:match(c,text+' '+item.name);
          const links=direct?detected:[...new Set([...preservedLinks,...detected.filter(name=>!matchNames||matchNames.includes(name))])];
          rows[index]={...item,links,phase:'done'};
        }catch{
          rows[index]={...item,phase:'recognition-error'};
        }
      }
      job.recognized++;
      if(batch)update(c,false);
    }
    const uploaded=rows.filter(i=>i.phase!=='upload-error');
    for(const i of uploaded)i.published=true;
    if(uploaded.length){
      try{await saveMaterialChange(async()=>{
        for(const i of uploaded){
          const live=items.get(i.id);
          if(live?.phase==='recognizing'){
            // A submitted CRF can link this published file while OCR is running.
            const extraLinks=linksFor(live,c).filter(name=>submittedStates.has(associationState(name,c)));
            i.links=[...new Set([...i.links,...extraLinks])];
          }
        }
        await persist(uploaded);uploaded.forEach(i=>items.set(i.id,i));
      });}
      catch{
        for(const i of uploaded){
          i.phase='upload-error';
          if(oldRows.has(i.id))items.set(i.id,oldRows.get(i.id));else items.delete(i.id);
        }
      }
    }
    const failures=rows.filter(i=>i.phase.endsWith('error'));
    const uploadFailures=failures.filter(i=>i.phase==='upload-error');
    uploadFailures.forEach(i=>URL.revokeObjectURL(i.url));
    const linked=rows.filter(i=>i.phase==='done'&&i.links.length).length;
    const unmatched=rows.filter(i=>i.phase==='done'&&!i.links.length).length;
    if(batch){
      jobs.delete(c);
      batchResults.set(c,{linked,unmatched,failures,unread:openCycle!==c});
    }else{
      const summary='已关联 '+linked+' 份资料'+(unmatched?'，另有 '+unmatched+' 份待手动关联':'');
      const warning=uploadFailures.length?'，'+uploadFailures.length+' 份未上传成功，请重新上传 JPG、PNG 或 PDF（小于 5 MB）':
        failures.length?'，'+failures.length+' 份识别失败':'';
      notify(summary+warning);
    }
    update(c);
  }
  function retryBatch(c){
    const result=batchResults.get(c);
    if(!result||jobs.has(c))return;
    const failed=result.failures.filter(item=>item.phase==='upload-error'||items.get(item.id)?.phase==='recognition-error');
    const reusable=failed.filter(item=>valid(item.file));
    const replacements=failed.length-reusable.length;
    function restart(files){
      if(!reusable.length&&!files.length)return;
      process(c,[...reusable.map(item=>item.file),...files],null,false,{previous:reusable});
    }
    if(replacements){
      notify('请重新选择 '+replacements+' 份未成功上传的资料');
      chooseFiles(restart);
    }else if(reusable.length)restart([]);
    else{closeBubble();notify('失败资料已处理');}
  }
  async function retry(i){
    if(!i||jobs.has(i.cycle)){notify('请等待本次处理完成');return;}
    if(i.example){
      const [,encoded]=i.url.split(',');
      const bytes=Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
      const file=new File([bytes],i.name,{type:'image/png'});
      await process(i.cycle,[file],null,false,{previous:[i],batch:false});
      return;
    }
    process(i.cycle,[i.file],i.links[0]||null,false,{previous:[i],batch:false});
  }
  function thumb(i,showProcessing){
    const failed=i.phase==='recognition-error';
    const status=showProcessing&&i.phase==='recognizing'
      ?'<span class="vm-overlay"><i></i>识别中</span>'
      :failed?'<img class="vm-recognition-badge" src="figma-clinical-assets/entry-recognition-failed.svg?v=2" alt="">':'';
    const thumbnail=i.kind==='form'
      ?'<img class="entry-form-icon" src="figma-clinical-assets/entry-form.svg" alt="">'
      :i.pdf?'<span>PDF</span>':'<img src="'+escape(i.url)+'" alt="">';
    return '<div class="vm-tile"><button class="entry-thumb" type="button" data-file="'+escape(i.id)+'" title="'+escape(i.name)+'" aria-label="'+escape(i.name)+'" aria-pressed="'+(context().selected===i.id)+'"'+(failed?' aria-description="识别失败"':'')+'>'+thumbnail+status+'</button></div>';
  }
  function get(c,n){
    return visible(c).filter(i=>linksFor(i,c).includes(n)&&
      (!i.example||i.phase!=='recognizing'||catalog.displayState(catalog.read(c,n))==='草稿'));
  }
  function linkedInOrder(c,n,base){
    const linked=get(c,n);
    return [...linked.filter(i=>i.example),...base,...linked.filter(i=>!i.example)];
  }
  function otherLinked(c,n){
    return visible(c).filter(i=>{const links=linksFor(i,c);return links.length>0&&!links.includes(n);});
  }
  function rail(c,n,base,expanded){
    const p=pending(c),linked=linkedInOrder(c,n,base),other=otherLinked(c,n);
    const thumbnails=(items,showProcessing=true)=>items.map(item=>thumb(item,showProcessing)).join('');
    const group=(key,label,items)=>items.length?'<details class="vm-material-group" data-material-group="'+key+'"'+(expanded.has(key)?' open':'')+'><summary>'+label+'</summary><div class="vm-material-group-items">'+thumbnails(items,key!=='other')+'</div></details>':'';
    const secondaryGroups=group('pending','未关联',p)+group('other','其他已关联',other);
    return '<div class="vm-scroll"><div class="vm-linked">'+thumbnails(linked)+'</div>'+
      (secondaryGroups?'<div class="vm-secondary-groups">'+secondaryGroups+'</div>':'')+'</div>';
  }
  function edit(i,stage,afterSave){openAssociationEditor(i,afterSave);}
  return {ready,tree,rail,edit,showLinks,retry,process,linkedInOrder,otherLinked,pending,items,remove,replaceFile,quickToggleCurrent,linksFor,canChangeAssociation};
};
