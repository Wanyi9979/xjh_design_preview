const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const records=new Map();const data={taskSets:{draft:[],sent:[],none:[]},executionTasks:[]};
 const window={researchDemo:data,clinicalTasks:{today:'2026-10-29'},researchProjectId:t=>t,saveResearchDemo(){},clinicalVisitStore:{status:v=>v.state,save:v=>records.set(v.id,{...v})}};
 const ctx={window,localStorage:{getItem:k=>records.get(k)||null},Date,Set,JSON};vm.runInNewContext(fs.readFileSync(__dirname+'/../workbench-task-policy.js','utf8'),ctx);return {P:window.workbenchTaskPolicy,data,records};
}
test('counts participants within projects and distinguishes packages for the same participant',()=>{const {P}=setup();const a=['S1','A','C1D1','','','','','','P1'],b=[...a];b[1]='B';const c={participantId:'S1',trial:'P2'};assert.equal(P.count([a,b,c]),2);assert.notEqual(P.packageKey(a),P.packageKey(b));});
test('window gates and patient-only permission are enforced even for uploads',()=>{const {P}=setup();const t={plannedAt:'2026-10-29 14:00',window:'10/29 14:00～18:00',canCaseExecute:true,scope:'today',fillMode:'个案可填'};assert.match(P.executionBlock(t),/尚未/);t.window='10/28 08:00～18:00';assert.match(P.executionBlock(t),/未开启/);t.allowOverdue=true;assert.equal(P.executionBlock(t),'');t.fillMode='仅患者填写';assert.match(P.executionBlock(t),/仅允许参与者/);});
test('adjustment preserves visit baseline, records reasons, and does not invent unspecified times',()=>{const {P}=setup();const t={plannedAt:'2026-10-28',baselineDate:'2026-10-22',windowRule:'提前1天/延后2天',scope:'today'};P.adjust(t,'2026-11-01','','门诊时间变更');assert.equal(t.plannedAt,'2026-11-01');assert.equal(t.baselineDate,'2026-10-22');assert.equal(t.window,'2026-10-31 ～ 2026-11-03');assert.equal(t.adjustmentHistory.length,1);t.scope='completed';assert.throws(()=>P.adjust(t,'2026-11-02','','原因'),/已完成/);});
test('termination closes only unfinished tasks in the current participant, project and visit',()=>{const {P,data,records}=setup();const v={id:'v1',projectId:'P1',participantId:'S1',name:'C1D1',state:'activated'};const row=['S1','A','C1D1','','','','','','P1'];data.taskSets.draft.push(row);data.executionTasks.push({trial:'P1',participantId:'S1',visit:'C1D1',scope:'today'},{trial:'P1',participantId:'S1',visit:'C1D1',scope:'completed'},{trial:'P1',participantId:'S1',visit:'C1D15',scope:'today'},{trial:'P2',participantId:'S1',visit:'C1D1',scope:'today'});P.terminate(v,'退出本次访视');assert.equal(data.taskSets.draft.length,0);assert.equal(data.taskSets.none.length,1);assert.deepEqual(data.executionTasks.map(t=>t.scope),['none','completed','today','today']);assert.equal(records.get('v1').state,'已终止');});

test('pending issue packages require an active or partially completed visit',()=>{const {P}=setup();const row=['S1','A','C1D1','','','','','','P1'];const visit={projectId:'P1',participantId:'S1',name:'C1D1',state:'completed'};for(const state of ['inactive','completed','terminated']){visit.state=state;assert.equal(P.eligible(row,[visit]),false);}for(const state of ['activated','partial']){visit.state=state;assert.equal(P.eligible(row,[visit]),true);}});


test('expired tasks without late entry end, while late-entry and completed tasks retain their scope',()=>{
 const {P}=setup();
 const task={plannedAt:'2026-10-28 09:00',window:'2026-10-28 08:00 ～ 2026-10-28 18:00',scope:'today',allowOverdue:false};
 P.refresh(task);assert.equal(task.scope,'ended');assert.equal(task.status,'已结束');assert.equal(P.due(task),false);assert.equal(P.closed(task),true);
 assert.throws(()=>P.adjust(task,'2026-10-30','09:00','改期'));
 task.allowOverdue=true;P.refresh(task);assert.equal(task.scope,'overdue');assert.equal(P.due(task),true);
 task.allowOverdue=false;task.scope='completed';P.refresh(task);assert.equal(task.scope,'completed');
 task.scope='none';P.refresh(task);assert.equal(task.scope,'none');
 task.scope='today';task.window='2026-10-29 08:00 ～ 2026-10-29 12:00';P.refresh(task);assert.equal(task.scope,'today');
 task.window='2026-10-29 08:00 ～ 2026-10-29 11:59';P.refresh(task);assert.equal(task.scope,'ended');
});
