// Task configuration is the first-level detail; form questions are a separate preview.
(() => {
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const upload=task=>task.executionType==='upload'||task.collectionMethod==='upload'||/上传/.test(task.method||'');
 window.clinicalTaskMethodLabel=task=>upload(task)?'上传文件':'填写表单';
 window.clinicalTaskNameMarkup=task=>esc(task.name||task.task);
 window.clinicalTaskFormLinkMarkup=task=>upload(task)?'':`表单：<button type="button" data-form-preview="${esc(task.formName||task.name||task.task)}">${esc(task.formName||task.name||task.task)}</button>`;
 window.clinicalTaskMethodMarkup=task=>window.clinicalTaskMethodLabel(task)+(upload(task)?'':`<small class="clinical-task-form-link">${window.clinicalTaskFormLinkMarkup(task)}</small>`);
 const resultTasks=new Map(),resultIds=new WeakMap();let resultSerial=0,resultDialog,resultOpener;
 const processed=task=>Boolean(task&&(task.scope==='completed'||task.state==='done'||task.completedAt||task.processedAt||task.executedAt||task.status==='已完成'));
 const ended=task=>Boolean(task&&(task.status==='已结束'||task.scope==='ended'||((task.state==='pending'||!task.state)&&window.workbenchTaskPolicy?.ended({...task,plannedAt:task.plannedAt||task.date,allowOverdue:task.allowOverdue??task.collectionDefinition?.allowOverdue??task.config?.overdue}))));
 window.clinicalTaskProcessingResultMarkup=(task,{none=false,reason=''}={})=>{
   if(ended(task))return '逾期未填，已自动过期';
   if(none||task?.scope==='none'||task?.state==='none')return `<span class="clinical-task-no-process-reason">${esc(task?.noProcessReason||reason||'暂无原因记录。')}</span>`;
   if(!processed(task))return '-';
   let id=resultIds.get(task);if(!id){id=String(++resultSerial);resultIds.set(task,id);resultTasks.set(id,task);}
   return `<button type="button" class="clinical-task-result-link" data-processing-result="${id}">查看结果</button>`;
 };
 document.addEventListener('click',event=>{
   const button=event.target.closest('[data-processing-result]');if(!button)return;
   const task=resultTasks.get(button.dataset.processingResult);if(!processed(task))return;
   if(!resultDialog){resultDialog=document.createElement('dialog');resultDialog.className='clinical-form-preview clinical-processing-result';resultDialog.setAttribute('aria-labelledby','clinical-processing-result-title');resultDialog.innerHTML='<header><h2 id="clinical-processing-result-title">处理结果</h2><button type="button" data-result-close aria-label="关闭处理结果">×</button></header><div class="clinical-form-preview-body"></div><footer><button type="button" data-result-close>关闭</button></footer>';document.body.append(resultDialog);resultDialog.addEventListener('click',e=>{if(e.target.closest('[data-result-close]')||e.target===resultDialog)resultDialog.close();});resultDialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});resultDialog.addEventListener('close',()=>{if(resultOpener?.isConnected)resultOpener.focus({preventScroll:true});});}
   resultOpener=button;resultDialog.querySelector('.clinical-form-preview-body').innerHTML=window.clinicalExecutionResultMarkup(task);window.showQuietDialog(resultDialog);resultDialog.querySelector('.clinical-form-preview-body').scrollTop=0;
 });
 const field=(name,value)=>`<div><dt>${name}</dt><dd>${esc(value||'—')}</dd></div>`;
 window.clinicalTaskDetailsMarkup=(task,{configuration={},executions=[task],unified=false,editableBaseline=false,packageNone=false,packageReason='',baselineDate=''}={})=>{
  const config={...configuration,...task.config},definition=task.collectionDefinition||{};
  const times=definition.collectionTimes?.map(time=>time.type==='fixed'?time.time:'当天任意时间')||config.times||[String(task.plannedAt||'').match(/\d{2}:\d{2}/)?.[0]].filter(Boolean);
  const showResults=unified&&!editableBaseline&&!packageNone;
  const baseline=baselineDate||task.baselineDate||config.date||task.date||task.plannedAt?.slice(0,10)||'';
  const executionStatus=row=>{
    const label=ended(row)?'已结束':row.status||({done:'已完成',pending:'未执行',none:'无需处理'})[row.state]||({completed:'已完成',none:'无需处理'})[row.scope]||'未执行';
    const display=['待执行','未执行'].includes(label)?'待处理':label;
    const state=display==='待发放'?' is-future':(row.scope==='completed'||row.state==='done'||display==='已完成')?' is-completed':(row.scope==='none'||row.state==='none')?' is-none':display==='已结束'?' is-none':display==='已逾期'?' is-overdue':'';
    return unified?`<span class="wb1-execution-status${state}">${esc(display)}</span>`:esc(label);
  };

  return `<div class="clinical-task-details"><section class="clinical-task-detail-section"><h3>任务信息</h3><dl><div><dt>任务名称</dt><dd>${window.clinicalTaskNameMarkup(task)}</dd></div>${field('访视',task.visitFull||task.visit)}<div><dt>采集方式</dt><dd>${window.clinicalTaskMethodMarkup({...task,formName:task.formName||config.formName})}</dd></div>${field('填写方式',task.fillMode||config.fillMode|| (task.canCaseExecute===false?'仅患者填写':'个案可填'))}<div class="is-full"><dt>任务说明</dt><dd>${esc(definition.description||config.description||'—')}</dd></div></dl></section><section class="clinical-task-detail-section">${unified?'<div class="clinical-task-section-head"><h3>采集配置</h3><small>配置来源：任务模板</small></div>':'<h3>采集配置</h3>'}<dl>${field('采集周期',config.cycle||task.cycle)}${field('时间基准',config.baseline||task.baseline||'访视日期')}${field('采集安排',times.length?times.length+'个时段（'+times.join('、')+'）':'未指定时间')}${field('时间窗口',task.windowRule||task.window)}${field('逾期执行',(definition.allowOverdue??config.overdue??task.allowOverdue)?'开启':'关闭')}${field('自动映射CRF',(definition.autoMapCrf??config.autoMap??task.autoMapCrf)?'开启':'关闭')}</dl></section><section class="clinical-task-detail-section">${unified?`<div class="clinical-task-section-head"><h3>任务生成</h3><small data-clinical-plan-count>共生成 ${executions.length} 个执行任务</small></div><div class="clinical-task-baseline"><div><strong>基准日期（访视日期）</strong><small>${editableBaseline?'以选择的日期为基准，自动计算任务执行时间':'以下为当前基准日期及执行计划。'}</small></div><div class="clinical-task-date"><input type="date" name="baselineDate" value="${esc(baseline)}" ${editableBaseline?'required':'disabled'} aria-label="基准日期（访视日期）"><img src="figma-clinical-assets/issue-date-calendar.svg" width="16" height="16" alt=""></div></div>`:`<h3>基准日期及生成结果</h3><p class="clinical-task-baseline">基准日期：${esc(baseline||'—')}</p>`}<div class="clinical-task-plan-wrap"><table><thead><tr><th>执行任务</th><th>计划日期</th><th>采集时间</th><th>允许执行窗口</th><th>状态</th>${showResults?'<th>处理结果</th>':''}</tr></thead><tbody data-clinical-plan-rows>${executions.map((row,index)=>`<tr><td>${esc(row.sequence||'第'+(index+1)+'次')}</td><td>${esc(row.plannedAt?.slice(0,10)||row.date||'—')}</td><td>${esc(String(row.plannedAt||'').match(/\d{2}:\d{2}/)?.[0]||'当天任意时间')}</td><td>${esc(row.window||'—')}</td><td>${executionStatus(row)}</td>${showResults?`<td>${window.clinicalTaskProcessingResultMarkup(row)}</td>`:''}</tr>`).join('')||`<tr><td colspan="${showResults?6:5}">暂无执行任务</td></tr>`}</tbody></table></div>${packageNone?`<div class="wb1-package-reason"><h4>无需处理原因</h4><p>${esc(packageReason||task.noProcessReason||'暂无原因记录。')}</p></div>`:''}</section></div>`;
 };
 const safeFileURL=value=>{const url=String(value||'');return /^(?:data:image\/(?:png|jpeg|gif|webp);base64,|data:application\/pdf;base64,|figma-clinical-assets\/|shared-assets\/)/i.test(url)?url:'';};
 window.captureClinicalExecution=async form=>{
  const files=[...(form.querySelector('input[type=file]')?.files||[])];
  const uploads=await Promise.all(files.map(file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({name:file.name,type:file.type,url:reader.result});reader.onerror=()=>reject(Error('文件读取失败，请重新选择文件'));reader.readAsDataURL(file);}))); 
  const labels={symptom:'是否出现相关症状',severity:'严重程度',note:files.length?'文件说明':'补充说明'};
  const answers=Object.entries(labels).filter(([key])=>form.elements[key]&&String(form.elements[key].value||'').trim()).map(([key,label])=>({label,value:String(form.elements[key].value).trim()}));
  return {uploads,formAnswers:files.length?[]:answers,executionNote:form.elements.note?.value.trim()||''};
 };
 window.clinicalExecutionResultMarkup=(task,{metadata=true}={})=>{
  const files=task.uploads||[],answers=task.formAnswers||[];
  const legacyAnswers=!upload(task)&&!answers.length?String(task.result||'').split(/[；;]/).map(text=>text.match(/^([^：:]{1,30})[：:](.+)$/)).filter(Boolean).map(match=>({label:match[1],value:match[2]})):[];
  const values=answers.length?answers:legacyAnswers;
  const body=upload(task)?(files.length?`<div class="clinical-result-images">${files.map(file=>{const url=safeFileURL(file.url),isImage=file.type?.startsWith('image/')||/\.(png|jpe?g|webp|gif)$/i.test(file.name||'');return url&&isImage?`<button type="button" class="clinical-result-image" data-result-image aria-label="查看大图：${esc(file.name)}"><img src="${esc(url)}" alt="${esc(file.name)}"></button>`:`<div class="clinical-result-file">${url?`<a href="${esc(url)}" download="${esc(file.name)}">${esc(file.name)}</a>`:esc(file.name)}</div>`;}).join('')}</div>`:`<p>${esc(task.result||task.noProcessReason||'任务尚未执行，暂无上传文件。')}</p>`):(values.length?`<dl class="clinical-result-answers">${values.map(answer=>`<div><dt>${esc(answer.label)}</dt><dd>${esc(Array.isArray(answer.value)?answer.value.join('、'):answer.value)}</dd></div>`).join('')}</dl>`:`<p>${esc(task.result||task.noProcessReason||'任务尚未执行，暂无填写结果。')}</p>`);
  return `<div class="clinical-execution-result">${metadata?`<p class="clinical-result-meta">${task.completedAt?'完成时间：'+esc(task.completedAt):''}${task.operator?'<br>执行人：'+esc(task.operator):''}</p>`:''}${body}</div>`;
 };
 let imageDialog=null;
 document.addEventListener('click',event=>{const trigger=event.target.closest('[data-result-image]');if(!trigger)return;const img=trigger.querySelector('img');if(!img||!safeFileURL(img.getAttribute('src')))return;if(!imageDialog){imageDialog=document.createElement('dialog');imageDialog.className='clinical-result-image-dialog';imageDialog.setAttribute('aria-label','上传图片大图');imageDialog.innerHTML='<header><span></span><button type="button" aria-label="关闭大图">×</button></header><div><img alt=""></div>';imageDialog.querySelector('button').onclick=()=>imageDialog.close();imageDialog.addEventListener('click',event=>{if(event.target===imageDialog)imageDialog.close();});document.body.append(imageDialog);}imageDialog.querySelector('header span').textContent='图片预览';imageDialog.querySelector('img').src=img.src;imageDialog.querySelector('img').alt=img.alt;imageDialog.showModal();});
 window.clinicalTaskResultsMarkup=(rows,reason='')=>`<div class="clinical-task-details"><h3>执行结果记录</h3>${rows.length?rows.map((task,index)=>`<section class="clinical-task-detail-section"><h3>${esc(task.name||task.task||'执行任务')} · ${esc(task.sequence||'第'+(index+1)+'次')}</h3><dl>${field('计划时间',task.plannedAt||task.date)}${field('处理时间',task.completedAt||task.processedAt||task.executedAt)}${field('执行人',task.operator)}<div class="is-full"><dt>执行结果</dt><dd>${window.clinicalExecutionResultMarkup(task,{metadata:false})}</dd></div></dl></section>`).join(''): `<p class="clinical-task-empty-result">${esc(reason?'无需处理原因：'+reason:'任务尚未执行，暂无执行结果记录。')}</p>`}</div>`;
})();
