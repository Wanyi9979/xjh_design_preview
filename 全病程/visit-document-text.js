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
})();
