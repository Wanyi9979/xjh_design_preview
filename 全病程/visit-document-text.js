// Lazy-load local assets as classic scripts so file:// previews work without a server.
(()=>{
 const loads=new Map();
 function load(name){if(!loads.has(name))loads.set(name,new Promise((ok,fail)=>{const s=document.createElement('script');s.src='vendor/visit-ocr/'+name+'-engine.js';s.onload=ok;s.onerror=()=>{loads.delete(name);fail(Error('Engine unavailable'));};document.head.append(s);}));return loads.get(name);}
 let worker,pdfModule,tail=Promise.resolve();
 async function ocr(bytes){
   await load('image');worker||=window.createVisitOCRWorker();
   return new Promise((ok,fail)=>{
     function stop(){worker.terminate();worker=null;fail(Error('Recognition failed'));}
     const timeout=setTimeout(stop,90000);
     worker.onerror=()=>{clearTimeout(timeout);stop();};
     worker.onmessage=e=>{if(!('text' in e.data||'error' in e.data))return;clearTimeout(timeout);if(e.data.error)fail(Error(e.data.error));else ok(e.data.text);};
     worker.postMessage(bytes,[bytes]);
   });
 }
 async function extract(file){
   if(!/\.pdf$/i.test(file.name))return ocr(await file.arrayBuffer());
   await load('pdf');const engine=await(pdfModule||=window.loadVisitPDF());
   const doc=await engine.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
   let text='';
   try{for(let n=1;n<=doc.numPages;n++){
     const page=await doc.getPage(n),content=await page.getTextContent();
     let chunk=content.items.map(x=>x.str||'').join(' ');
     if(!chunk.trim()){const raw=page.getViewport({scale:1}),v=page.getViewport({scale:Math.min(2,2000/Math.max(raw.width,raw.height))}),canvas=document.createElement('canvas');canvas.width=Math.ceil(v.width);canvas.height=Math.ceil(v.height);await page.render({canvasContext:canvas.getContext('2d'),viewport:v}).promise;const blob=await new Promise(resolve=>canvas.toBlob(resolve));chunk=await ocr(await blob.arrayBuffer());}
     text+=' '+chunk;page.cleanup();
   }}finally{await doc.destroy();}return text;
 }
 window.visitDocumentText=file=>{const result=tail.then(()=>extract(file));tail=result.catch(()=>{});return result;};
 // Text extraction does not carry coordinates. Only accept labeled, unambiguous values.
 window.visitReplacementValues=(form,raw)=>{
   const text=String(raw||'').normalize('NFKC');
   const number='[+-]?\\d+(?:\\.\\d+)?(?![\\d.])';
   const date='\\d{4}[-/年]\\s*\\d{1,2}[-/月]\\s*\\d{1,2}(?:日)?';
   const read=(label,value)=>{
     const matches=new Set(Array.from(text.matchAll(new RegExp(`(?:${label})(?:[ \\t]*\\([^()\\n]{1,16}\\))?\\s*[:：]?\\s*(${value})`,'gi')),m=>m[1].trim()).filter(Boolean));
     return matches.size===1?matches.values().next().value:undefined;
   };
   const collected=read('采集日期|报告日期|检查日期|测量日期|记录日期|采样日期',date);
   const out=[collected?.replace(/[-年月]/g,'/').replace(/[日\s]/g,'')];
   if(form==='CT检查'){
     out[1]=read('靶病灶长径|肿瘤大小|病灶大小',`${number}\\s*(?:cm|mm)`)?.replace(/\s*(cm|mm)$/i,' $1');
     out[2]=read('结节数目|病灶数量|结节数量','\\d+(?![\\d.])');
     out[3]=read('影像结论|检查结论|诊断意见','[^\\n\\r]+?(?=\\s*(?:报告由|检验者|复核者|报告医师|医生签名|$)|\\n)');
     const lymph=read('纵隔淋巴结|是否伴淋巴结肿大','未见(?:明显)?肿大|未见异常|未见|未及|肿大|[是否]');
     if(lymph)out[4]=/^(?:未|否)/.test(lymph)?'否':'是';
   }else if(form==='血常规'){
     out[1]=read('白细胞计数|白细胞|\\bWBC\\b',number);
     out[2]=read('血红蛋白|\\bHGB\\b|\\bHB\\b',number);
     out[3]=read('血小板计数|血小板|\\bPLT\\b',number);
   }else if(form==='生命体征'){
     out[1]=read('体温',number);out[2]=read('脉搏|心率',number);
     out[3]=read('血压', '\\d{2,3}\\s*[/／]\\s*\\d{2,3}(?!\\d)')?.replace(/\s/g,'');
   }else{
     const line='[^\\n\\r]+?(?=\\s*(?:补充记录|备注|检验者|复核者|$)|\\n)';
     out[1]=read('检查结果|记录结果',line);out[2]=read('补充记录',line);out[3]=read('备注',line);
   }
   return out;
 };
})();
