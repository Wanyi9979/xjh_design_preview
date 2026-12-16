"use strict";

const tabs = [
  { id: "files", label: "我的资料" },
  { id: "match", label: "匹配项目" },
  { id: "apps", label: "我的报名" },
];
const categories = [
  { id: "record", label: "近期病历", hint: "门诊病历、出院小结", sample: "近期门诊病历.pdf" },
  { id: "exam", label: "检查资料", hint: "病理报告、基因检测、影像报告", sample: "病理检查报告.pdf" },
  { id: "lab", label: "30 天内检验", hint: "血常规、生化检验报告", sample: "近期血常规.pdf" },
];
const projects = [
  {"id": "egfr", "title": "EGFR-TKI 耐药后线联合研究", "indication": "肺癌", "phase": "II 期", "score": 92, "summary": "评估联合方案在 EGFR-TKI 耐药 NSCLC 患者中的有效性与安全性。", "inclusion": "EGFR-TKI 治疗失败的肺癌", "centers": ["高博上海中心", "高博北京中心", "联盟合作医院·广州"], "addresses": {"高博上海中心": "上海市浦东新区张江路 1238 号", "高博北京中心": "北京市朝阳区望京街 10 号", "联盟合作医院·广州": "广州市天河区黄埔大道中 399 号"}, "missing": [["病理报告", "入选「确诊 NSCLC」患者情况未提及组织学类型"], ["基因检测报告", "入选「EGFR 突变」结果未提供 / 资料中未抽出"]], "request": "请补充病理报告及基因检测报告，供研究中心进一步审核。"},
  {"id": "lung", "title": "肿瘤免疫治疗新药研究", "indication": "实体瘤", "phase": "II 期", "score": 81, "summary": "探索新型免疫治疗药物在特定肿瘤人群中的初步疗效与耐受性。", "inclusion": "标准治疗失败的晚期实体瘤", "centers": ["高博上海中心", "高博北京中心"], "addresses": {"高博上海中心": "上海市浦东新区张江路 1238 号", "高博北京中心": "北京市朝阳区望京街 10 号"}, "missing": [["基因检测报告", "入选「驱动基因突变」患者情况未提及"], ["免疫组化报告", "入选「PD-L1 表达」结果未提供"]], "request": "请补充基因检测报告及免疫组化报告，供研究中心进一步审核。"},
  {"id": "solid", "title": "实体瘤新药探索研究", "indication": "实体瘤", "phase": "II 期", "score": 74, "summary": "评估新药在晚期实体瘤患者中的安全性与初步有效性。", "inclusion": "一线治疗失败的晚期实体瘤", "centers": ["联盟合作·广州", "高博上海中心"], "addresses": {"联盟合作·广州": "广州市天河区黄埔大道中 399 号", "高博上海中心": "上海市浦东新区张江路 1238 号"}, "missing": [["头颅磁共振", "排除「活动性脑转移」依据不足，资料中未提及"], ["近期影像学报告", "入选「可测量病灶」患者情况未抽出"]], "request": "请补充头颅磁共振及近期影像学报告，供研究中心进一步审核。"},
  { id: "target", title: "非小细胞肺癌靶向治疗研究", indication: "肺癌", phase: "Ⅱ 期", score: 88, summary: "评估靶向方案在特定基因变异人群中的疗效。", centers: ["高博上海中心", "联盟南京研究中心"], request: "请补充基因检测报告及既往治疗记录。" },
  { id: "demo-breast", title: "乳腺癌靶向治疗探索研究", indication: "乳腺癌", phase: "I 期", summary: "观察试验方案在既往接受过治疗的晚期乳腺癌患者中的安全性。", inclusion: "既往接受过系统治疗的晚期乳腺癌", request: "请补充近期病理报告及 HER2 检测结果，供研究中心审核。" },
  { id: "demo-colorectal", title: "结直肠癌联合方案研究", indication: "结直肠癌", phase: "III 期", summary: "比较两种研究方案在转移性结直肠癌患者中的疗效与安全性。", inclusion: "转移性结直肠癌" },
  { id: "demo-lymphoma", title: "B 细胞淋巴瘤新药研究", indication: "B 细胞淋巴瘤", phase: "I/II 期", summary: "评估研究药物在复发或难治性 B 细胞淋巴瘤患者中的耐受性与初步疗效。", inclusion: "复发或难治性 B 细胞淋巴瘤" },
  { id: "demo-ovarian", title: "卵巢癌维持治疗研究", indication: "卵巢癌", phase: "II/III 期", summary: "观察研究方案用于卵巢癌维持治疗时的疾病进展情况与安全性。", inclusion: "完成初始治疗后的卵巢癌" },
  { id: "demo-gastric", title: "胃癌联合治疗方案研究", indication: "胃癌", phase: "II 期", summary: "评估联合研究方案在晚期胃癌患者中的疗效和安全性。", inclusion: "既往接受过系统治疗的晚期胃癌" },
];
const matchApplicationFixtures = [
  ["review", "solid", "高博上海中心"],
  ["supplement", "demo-breast", "联盟杭州研究中心"],
  ["enrolled", "demo-lymphoma", "高博北京中心"],
  ["notPassed", "demo-gastric", "高博上海中心"],
];
const regions = {
  all: {label:"全部地区", centers:null},
  east: {label:"华东地区", centers:["高博上海中心", "联盟南京研究中心", "联盟杭州研究中心"]},
  north: {label:"华北地区", centers:["高博北京中心"]},
  south: {label:"华南地区", centers:["联盟合作医院·广州", "联盟合作·广州"]},
  central: {label:"华中地区", centers:[]},
  northeast: {label:"东北地区", centers:[]},
  southwest: {label:"西南地区", centers:["联盟成都研究中心"]},
  northwest: {label:"西北地区", centers:[]},
};
const uploadLimit = 10;
const statuses = {
  review: { label: "审核中", tone: "" },
  supplement: { label: "待补充", tone: "warn" },
  enrolled: { label: "已通过", tone: "good" },
  notPassed: { label: "未通过", tone: "warn" },
};
const storeKey = "gaobo-patient-demo-standalone-v1";
const get = (id) => document.getElementById(id);
const view = get("view");
const sheet = get("sheet");
const defaultStatus = get("phone-status").innerHTML;
const figmaImage = (file, attributes = "") => '<img src="figma-scan-assets/' + file + '" alt="" ' + attributes + '>';
const postImage = (file, attributes = "") => '<img src="figma-match-assets/' + file + '" alt="" ' + attributes + '>';
const hospitalLogo = '<img src="figma-scan-assets/intro-logo.png" width="108" height="28" alt="中国药科大学附属上海高博肿瘤医院">';
const introStages = ["intro", "scan-home", "match-about"];
const postStages = ["match-about", "match-supplement"];
const scanStages = ["intro", "upload", "receipt", "scan-home"];
const projectById = (id) => projects.find((project) => project.id === id);
const categoryById = (id) => categories.find((category) => category.id === id);
const appKey = (app) => app.id || app.project;
const applicationFor = (id) => state.apps.find((app) => app.project === id && (!app.id || app.featured));
const applicationByKey = (id) => state.apps.find((app) => appKey(app) === id);
const safe = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
const date = (time) => new Intl.DateTimeFormat("zh-CN", {month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(time);
const button = (label, action, style = "secondary", attributes = "") => '<button type="button" class="' + style + '" data-action="' + action + '" ' + attributes + '>' + label + '</button>';
const pill = (label, tone = "") => '<span class="pill ' + tone + '">' + label + '</span>';

function initialState() {
  return { scanFiles: [], scanSubmitted: false, matchFixturesLoaded: false, supplementDrafts: {}, files: [], apps: [], visible: null, latest: null, job: null, round: 0, doctor: false, region: "all", regionTouched: false };
}
function restore() {
  try {
    const stored = JSON.parse(localStorage.getItem(storeKey));
    const saved = {...initialState(), ...stored};
    if (!stored?.regionTouched) saved.region = "all";
    saved.apps = saved.apps.filter((app) => !["match-demo-passed", "match-demo-rejected"].includes(app.id));
    for (const [status, project, center] of matchApplicationFixtures) {
      if (project === "solid") continue;
      const app = saved.apps.find((item) => item.id === "match-demo-" + status && item.project === "solid");
      if (!app) continue;
      app.project = project;
      app.center = center;
      if (app.feedback === "基因检测报告：入选「驱动基因突变」患者情况未提及；免疫组化报告：入选「PD-L1 表达」结果未提供") {
        app.feedback = projectById(project).request;
      }
      for (const file of saved.files) {
        if (app.attachments.includes(file.id)) file.project = project;
      }
    }
    return saved;
  } catch {
    return initialState();
  }
}
let state = restore();
let previewFlow = "scan";
let route = { tab: "match", stage: previewFlow };
let timer, toastTimer;

function save() {
  try { localStorage.setItem(storeKey, JSON.stringify(state)); } catch {}
}
function flash(message) {
  get("toast").textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { get("toast").textContent = ""; }, 2300);
}
function navigate(tab, extra = {}) {
  route = { tab, ...extra };
  render();
  view.scrollTop = 0;
  view.focus({preventScroll:true});
}
function render() {
  const stageTitles = { scan:"扫一扫", notify:"服务通知", intro:"平台介绍", upload:"上传资料", receipt:"提交成功" };
  const heading = stageTitles[route.stage] || (route.project ? "项目详情" : route.application ? "报名详情" : {match:"匹配结果", files:"我的资料", apps:"我的报名"}[route.tab]);
  const canGoBack = route.project || route.application || route.stage === "intro" || route.stage === "upload";
  const scanning = route.stage === "scan";
  const postMatch = postStages.includes(route.stage) || (!route.stage && !!state.visible);
  const postTabs = postMatch && !route.stage && !route.project && !route.application;
  const libraryNote = postTabs && route.tab === "files";
  const figmaScreen = scanStages.includes(route.stage) || postMatch;
  const introduction = introStages.includes(route.stage);
  view.parentElement.classList.toggle("is-figma-scan", figmaScreen);
  view.parentElement.classList.toggle("is-platform-intro", introduction);
  view.parentElement.classList.toggle("is-post-match", postMatch);
  view.parentElement.classList.toggle("has-post-tabs", postTabs);
  view.parentElement.classList.toggle("has-library-note", libraryNote);
  get("library-note").hidden = !libraryNote;
  const libraryRematch = get("library-rematch");
  const matching = Boolean(state.job);
  libraryRematch.disabled = matching;
  libraryRematch.setAttribute("aria-busy", String(matching));
  libraryRematch.querySelector("img").src = "figma-match-assets/" + (matching ? "rematch-loading.svg" : "library-rematch.svg");
  get("library-rematch-label").textContent = matching ? "匹配中" : "重新匹配";
  view.parentElement.classList.toggle("main-list", postTabs && route.tab !== "files");
  view.parentElement.classList.toggle("is-figma-receipt", route.stage === "receipt");
  const footer = get("figma-footer");
  footer.innerHTML = postMatch ? renderMatchFooter() : figmaScreen ? renderScanFooter() : "";
  footer.hidden = !footer.innerHTML;
  get("phone-status").innerHTML = figmaScreen ? '<span>9:41</span><span class="figma-signals">' +
    figmaImage("status-bars.svg") + figmaImage("status-wifi.svg") +
    (postTabs && route.tab === "files" ? postImage("files-status-battery.svg") : figmaImage("status-battery.svg")) + '</span>' : defaultStatus;
  view.parentElement.classList.toggle("is-scanning", scanning);
  view.parentElement.classList.toggle("is-intro", route.stage === "intro");
  view.parentElement.classList.toggle("is-first-upload", route.stage === "upload");
  view.parentElement.classList.toggle("is-notify", route.stage === "notify");
  const originalContent = route.stage === "upload" || route.stage === "receipt" || route.project ||
    (!route.stage && !route.application && ["match", "files"].includes(route.tab));
  view.parentElement.classList.toggle("is-original-content", !!originalContent);
  get("header").innerHTML = postMatch && !introduction ? renderMatchHeader() : figmaScreen ? renderScanHeader() : scanning ? '<strong>扫一扫</strong>' : '<div class="brand">'  + (canGoBack
    ? '<button class="back" type="button" data-action="back" aria-label="返回">‹</button>'
    : '<span class="brand-icon" aria-hidden="true">＋</span>') +
    '<strong>' + heading + '</strong></div><button class="capsule" type="button" data-action="demo" aria-label="演示控制">••• <em>◎</em></button>';
  get("nav").hidden = !postTabs;
  get("nav").innerHTML = postMatch ? renderMatchNav() : tabs.map((tab) => '<button type="button" data-action="tab" data-id="' + tab.id + '"' +
    (route.tab === tab.id ? ' aria-current="page"' : '') + '><span class="nav-icon" aria-hidden="true">' +
    '<i class="glyph glyph-' + tab.id + '"></i></span>' + tab.label + '</button>').join("");
  view.innerHTML = route.stage ? renderStage() : route.project ? renderProject(route.project) : route.application ? renderApplication(route.application)
    : route.tab === "files" ? renderFiles() : route.tab === "apps" ? renderApps() : renderMatches();
}

function renderStage() {
  switch (route.stage) {
    case "scan":
      return '<section class="scan-wrap"><h1 class="hero-title">扫描医生二维码</h1>' +
        '<div class="scan-frame" aria-hidden="true"><span class="corner tl"></span><span class="corner tr"></span>' +
        '<span class="corner bl"></span><span class="corner br"></span><span class="scan-line"></span></div>' +
        '<p class="scan-hint">将二维码放入框内，即可自动扫描</p>' +
        button("模拟扫码", "scan-code", "action scan-button") + '</section>';
    case "notify":
      return '<section class="mp-notify"><div class="sys">今天</div><button type="button" class="mp-card" data-action="open-notify">' +
        '<div class="hd"><span class="ico" aria-hidden="true">联</span><span class="name">联盟临床试验招募</span>' +
        '<span class="time">刚刚</span></div><div class="body-t">临床试验匹配通知</div><p class="body-d">' +
        (state.job && !state.visible ? "资料正在匹配，完成后可查看项目。" : "您的临床试验匹配已完成，可点击查看") +
        '</p><div class="tip">点击进入小程序 ›</div></button></section>';
    case "match-supplement":
      return renderMatchSupplement();
    case "match-about":
    case "intro":
    case "scan-home":
      return renderPlatformIntroduction();
    case "upload":
      return renderScanUpload();
    case "receipt":
      return '<section class="figma-receipt" aria-labelledby="submission-title"><div class="receipt-card">' + figmaImage("receipt-success.svg") +
        '<h1 id="submission-title">提交成功</h1><p>我们已接收到您上传的病历材料，正在为您匹配合适的临床试验项目。预计约 10 分钟完成，请稍后查看。</p></div>' +
        button("返回", "scan-return", "figma-button") + '</section>';
  }
}

function renderScanHeader() {
  const back = button(figmaImage("nav-back.svg"), route.stage === "receipt" ? "scan-return" : "back", "figma-back", 'aria-label="返回"');
  const about = route.stage === "match-about";
  const left = !about && introStages.includes(route.stage) ? '<div class="figma-intro-brand">' +
    (route.returnTo ? back : "") +
    hospitalLogo + '</div>' : back;
  const title = about ? "平台介绍" : route.stage === "upload" ? "上传资料" : "";
  return left + (title ? '<strong class="figma-title">' + title + '</strong>' : "") +
    button(figmaImage("nav-circle.svg") + '<span aria-hidden="true"></span>' + figmaImage("nav-dots.svg"),
      "demo", "figma-capsule", 'aria-label="演示控制"');
}
function renderScanFooter() {
  if (route.returnTo) return "";
  if (route.stage === "intro") return button("上传资料并开始匹配", state.doctor ? "first-upload" : "show-permission", "figma-button");
  if (route.stage === "upload") return button("开始匹配", "scan-submit", "figma-button", state.scanFiles.length ? "" : "disabled");
  if (route.stage === "scan-home") return button("已提交材料，正在匹配中...", "scan-submit", "figma-button", "disabled");
  return "";
}
function renderPlatformIntroduction() {
  const benefits = [
    ["pill", "获取新疗法机会", "了解前沿治疗方案"],
    ["shield", "严格安全保障", "全程规范专业"],
    ["team", "专业团队支持", "专业人员陪伴指导"],
  ];
  const sections = [
    ["关于平台",
      "上海高博肿瘤医疗联盟依托上海高博肿瘤医院的专业医疗与科研资源，联合全国多家临床研究中心，致力于肿瘤领域的临床研究与创新疗法探索。",
      "平台汇集优质临床试验资源，为患者提供项目匹配与专业指导，帮助患者探索更多潜在的治疗机会。"],
    ["什么是临床试验", "很多患者在常规治疗之外，会希望了解有没有新的治疗方案可以选择。临床试验，就是用来验证新药、新疗法安全性和有效性的医学研究。<br>符合条件的受试者，有机会免费使用试验相关的研究药物、接受方案要求的相关检查，同时得到研究团队密切的随访观察。"],
    ["您可以获得", "如果您想了解自己是否有机会参与合适的临床试验，可以向我们提供您的相关病史资料，包括疾病诊断、分期、既往治疗用药记录、近期检验及检查报告等信息。我们会基于您的病情，智能筛选匹配条件相符的在研项目，协助您对接对应的医院研究中心。"],
  ];
  return '<article><section class="figma-intro-hero">' +
    figmaImage("intro-shadow.svg", 'class="shadow"') + figmaImage("intro-shadow-small.svg", 'class="shadow-small"') +
    figmaImage("intro-hero.png", 'class="art"') +
    '<div class="copy"><h1>临床试验<span>招募平台</span></h1>' +
    '<p><span>连接患者与临床研究，</span><span>为更多治疗选择提供机会</span></p>' +
    figmaImage("intro-line.svg", 'class="underline"') + '</div></section><div class="figma-intro-body">' +
    '<div class="figma-benefits">' +
    benefits.map(([icon, title, caption]) => '<div class="figma-benefit"><span class="figma-benefit-icon">' +
      figmaImage("benefit-" + icon + ".svg") + '</span><div><strong>' + title +
      '</strong><small>' + caption + '</small></div></div>').join("") + '</div>' +
    sections.map(([title, ...paragraphs]) => '<section class="figma-intro-section"><h2 class="figma-section-title">' +
      title + '</h2>' + paragraphs.map((copy) => '<p>' + copy + '</p>').join("") + '</section>').join("") + '</div></article>';
}
function renderRecordGuide(assets) {
  const guide = [
    ["近期病历", "门诊病历、出院小结等"],
    ["检查报告", "基因检测、免疫组化、病理报告、CT、磁共振等"],
    ["30天内检验材料", "近期血常规、生化、肿瘤标志物等检验单"],
  ];
  return '<section class="figma-upload-head">' + assets.halo + assets.shadow + '<span class="art">' + figmaImage("upload-hero.png") +
    '</span><h1>上传您的病历资料</h1><p>我们将根据您的病历，为您匹配合适的临床试验项目。</p></section>' +
    '<section class="figma-upload-guide"><h2>建议准备以下资料：</h2><ul>' +
    guide.map(([title, hint], index) => '<li>' + figmaImage(assets.uniformDots || index === 2 ? "upload-dot-last.svg" : "upload-dot.svg") +
      '<div><strong>' + title + '</strong><p>' + hint + '</p></div></li>').join("") + '</ul></section>';
}
function renderRecordGrid(tiles, addControl) {
  return tiles ? '<div class="figma-file-grid">' + tiles + addControl + '</div>' : addControl;
}
function renderScanUpload() {
  const tiles = state.scanFiles.map((file) => '<div class="figma-file-thumb" title="' + safe(file.name) + '">' +
    button(figmaImage("upload-sample.png", 'class="photo"'), "scan-preview", "figma-file-open",
      'data-id="' + safe(file.id) + '" aria-label="查看大图 ' + safe(file.name) + '"') +
    button(figmaImage("upload-close.svg"), "scan-remove",
      "figma-file-remove", 'data-id="' + safe(file.id) + '" aria-label="移除 ' + safe(file.name) + '"') + '</div>').join("");
  const add = state.scanFiles.length >= uploadLimit ? "" : state.scanFiles.length ?
    button(figmaImage("upload-add.svg"), "scan-add", "figma-file-add", 'aria-label="添加文件"') :
    button('<strong>+ 点击添加文件</strong><small>支持 PDF / 图片，单张不超过 15MB</small>', "scan-add", "figma-file-empty");
  return '<article class="figma-upload">' + renderRecordGuide({
    halo:figmaImage("upload-halo.svg", 'class="halo"'),
    shadow:figmaImage("upload-shadow.svg", 'class="shadow"'),
  }) + '<section class="figma-upload-files"><h2 class="figma-section-title">病历资料</h2>' +
    renderRecordGrid(tiles, add) +
    '<p class="figma-upload-tip">' + figmaImage("upload-info.svg") + '请确保资料完整、清晰，便于准确识别</p></section></article>';
}
function libraryHasPhoto(file) {
  return categories.some((category) => file.name === category.sample) ||
    file.name === "门诊复查病历.jpg" || file.name === "中心审核补充材料.pdf" ||
    !!file.project && /^补充病历 \d+\.jpg$/.test(file.name);
}
function renderFiles() {
  const tiles = state.files.map((file) => {
    const attrs = 'data-id="' + safe(file.id) + '"';
    const preview = libraryHasPhoto(file) ? button(postImage("supplement-photo.png", 'class="photo"'), "library-preview",
      "figma-file-open", attrs + ' aria-label="查看大图 ' + safe(file.name) + '"') :
      '<span class="library-file-label">' + safe(file.name) + '</span>';
    const remove = button(postImage("supplement-close.svg"), "remove-file", "figma-file-remove",
      attrs + ' aria-label="移除 ' + safe(file.name) + '"');
    return '<div class="figma-file-thumb" title="' + safe(file.name) + '">' + preview + remove + '</div>';
  }).join("");
  const nextCategory = categories.find((category) => !state.files.some((file) => file.category === category.id)) ||
    categories.find((category) => state.files.filter((file) => file.category === category.id).length < uploadLimit);
  const addAttr = nextCategory ? 'data-id="' + nextCategory.id + '" aria-label="添加文件"' : "";
  const add = !nextCategory ? "" : tiles ? button(postImage("supplement-add.svg"), "add-file", "figma-file-add", addAttr) :
    button('<strong>+ 点击添加文件</strong><small>支持 PDF / 图片，单张不超过 15MB</small>', "add-file", "figma-file-empty", addAttr);
  return '<article class="match-files">' + renderRecordGuide({
    halo:postImage("files-halo.svg", 'class="halo"'),
    shadow:postImage("files-shadow.svg", 'class="shadow"'),
    uniformDots:true,
  }) + '<section class="figma-upload-files"><h2 class="figma-section-title">病历资料</h2>' + renderRecordGrid(tiles, add) +
    '<p class="figma-upload-tip">' + postImage("files-info.svg") + '请确保资料完整、清晰，便于准确识别</p></section></article>';
}
function seedMatchApplications() {
  const existingIds = new Set(state.apps.map((app) => app.id));
  let added = false;
  const day = 86400000;
  const now = Date.now();
  for (const [index, [status, project, center]] of matchApplicationFixtures.entries()) {
    const id = "match-demo-" + status;
    if (existingIds.has(id)) continue;
    const history = [{label:"提交报名", time:now - (5 + index) * day}];
    if (status === "enrolled") {
      history.push({label:"补充材料", time:now - 4 * day}, {label:"审核通过", time:now - 2 * day});
    }
    if (status === "enrolled") history.push({label:"报名申请已通过", time:now - day});
    if (status === "notPassed") history.push({label:"未通过", time:now - day});
    state.apps.push({
      id, project, featured:index === 0, center, status,
      feedback:status === "supplement" ? projectById(project).request : "",
      attachments:[], history,
    });
    added = true;
  }
  if (!added) return;
  state.matchFixturesLoaded = true;
  save();
}
function renderMatchNav() {
  return [
    ["match", "首页", route.tab === "match" ? "home-active.svg" : "home.svg"],
    ["files", "我的资料", route.tab === "files" ? "files-folder-active.svg" : "folder.svg"],
    ["apps", "我的报名", route.tab === "apps" ? "user-active.svg" : "user.svg"],
  ].map(([id, label, icon]) => button(postImage(icon) +
    '<span>' + label + '</span>', "tab", "", 'data-id="' + id + '"' + (route.tab === id ? ' aria-current="page"' : ''))).join("");
}
function renderMatchHeader() {
  const home = !route.stage && !route.project && !route.application && route.tab === "match";
  let title = "";
  if (!home) title = route.stage === "match-supplement" ? "补充资料" :
    route.application ? "项目详情" : route.project ? "项目报名" : route.tab === "apps" ? "我的报名" : "我的资料";
  return (home ? '<div class="figma-intro-brand">' + hospitalLogo + '</div>' :
    button(figmaImage("nav-back.svg"), "back", "figma-back", 'aria-label="返回"') +
    '<strong class="figma-title">' + title + '</strong>') +
    button(figmaImage("nav-circle.svg") + '<span aria-hidden="true"></span>' + figmaImage("nav-dots.svg"),
      "demo", "figma-capsule", 'aria-label="演示控制"');
}
function renderMatchFooter() {
  if (route.stage === "match-supplement") return button("提交", "match-submit-supplement", "figma-button");
  if (route.project) return button("立即报名", "enroll", "figma-button");
  return "";
}
function renderMatchRing(project, enrollment = false) {
  const images = enrollment ? postImage("enroll-ring-bg.svg") + postImage("enroll-ring-progress.svg") : postImage("home-ring.svg");
  return '<div class="match-ring-design' + (enrollment ? ' enroll-ring' : '') + '" aria-label="匹配度 ' + project.score + '">' +
    images + '<span>' + project.score + (enrollment ? '%' : '') + '<small>匹配</small></span></div>';
}
function renderMatchTags(project, enrollment = false) {
  return '<div class="match-tags"><span class="match-tag' + (enrollment ? ' phase">' : '">分期：') +
    safe(project.phase) + '</span><span class="match-tag' + (enrollment ? ' indication">适应症 · ' : '">适应症：') +
    safe(project.indication) + '</span></div>';
}
function renderRematchStatus() {
  if (!state.job && !state.latest) return "";
  const ready = !!state.latest;
  const title = ready ? "已匹配完成" : "正在重新匹配，预计需要10分钟";
  const description = ready ? "更新后可查看最新匹配结果" : "您可以放心离开，当前展示为上次匹配结果";
  return '<div class="match-rematch-status"><div class="status-copy" role="status"><span class="status-icon' +
    (ready ? ' status-ready-icon' : ' status-loading-icon') + '">' + postImage(ready ? "rematch-ready.svg" : "rematch-loading.svg") +
    '</span><div><p class="status-title">' + title + '</p><p class="status-note">' + description + '</p></div></div>' +
    (ready ? button("更新列表", "show-new", "") : "") + '</div>';
}
function pendingSupplementApplications() {
  return state.apps.filter((app) => app.status === "supplement");
}
function renderSupplementReminder() {
  const count = pendingSupplementApplications().length;
  if (!count) return "";
  return button('<span class="reminder-copy"><span class="reminder-icon">' + postImage("reminder-bell.svg") +
    '</span><span>有 ' + count + ' 个项目资料待补充</span></span><span class="reminder-link">去补充</span>',
    "pending-supplements", "match-supplement-reminder");
}
function renderMatches() {
  const filter = route.filter || "all";
  const visible = state.visible?.ids || [];
  const region = regions[state.region] || regions.all;
  const ids = visible.filter((id) => (!region.centers || projectById(id).centers.some((center) => region.centers.includes(center))) &&
    (filter === "all" || !!applicationFor(id) === (filter === "applied")));
  const filters = [["all", "全部"], ["recruiting", "招募中"], ["applied", "已报名"]].map(([id, label]) =>
    button(label, "match-filter", "", 'data-id="' + id + '" aria-pressed="' + (filter === id) + '"')).join("");
  return '<article class="match-home"><section class="match-home-banner">' + postImage("home-shadow.svg", 'class="shadow"') +
    postImage("home-shadow-small.svg", 'class="shadow-small"') + postImage("home-hero.png", 'class="art"') +
    '<div class="copy"><h1>临床试验<span>招募平台</span></h1><p><span>连接患者与临床研究，</span><span>为更多治疗选择提供机会</span></p>' +
    button('平台介绍<span aria-hidden="true">›</span>', "match-about", "") + '</div></section>' + renderSupplementReminder() +
    '<div class="row match-heading"><h2>项目匹配结果</h2>' +
    button(region.label + '<span class="match-region-arrow">' + postImage("region-arrow.svg") + '</span>',
      "open-region", "match-region-toggle", 'aria-haspopup="dialog"') +
    '</div>' + renderRematchStatus() + '<div class="match-filters" aria-label="筛选匹配项目">' + filters + '</div>' +
    (ids.length ? '<div class="match-card-list">' + ids.map(renderCard).join("") + '</div>' :
      '<div class="match-empty-results" role="status"><div class="match-empty-picture">' +
      postImage("match-empty.png") + '</div><p>暂无数据</p></div>') + '</article>';
}
function renderCard(id) {
  const project = projectById(id);
  const app = applicationFor(id);
  return '<article class="match-card" data-result-project="' + id + '"><div class="match-card-main"><div><h3>' + safe(project.title) +
    '</h3>' + renderMatchTags(project) + '<p><b>项目介绍：</b>' + safe(project.summary) + '</p></div>' +
    renderMatchRing(project) + '</div><div class="row match-card-footer"><span class="match-card-status">' +
    (app ? "已报名" : "招募中") + '</span>' + button(app ? "查看详情" : "我要报名", "project", "match-outline" +
      (app ? " neutral" : ""), 'data-id="' + id + '"') + '</div></article>';
}
function renderMatchSummary(project, app = null) {
  const address = app && project.addresses?.[app.center];
  const center = app ? '<p><b>报名中心：</b><span class="center-address">' + safe(app.center) +
    (address ? '（' + safe(address) + '）' : '') + '</span></p>' : "";
  return '<div class="match-summary">' + center + '<p><b>推荐医生：</b>刘志远</p>' +
    '<p><b>试验目的：</b>' + safe(project.summary) +
    '</p><p><b>适应症：</b>' + safe(project.inclusion || project.indication) + '</p></div>';
}
function renderProject(id) {
  const project = projectById(id);
  const centers = project.centers.map((center, index) => '<label class="match-center">' +
    '<input type="radio" name="center" value="' + safe(center) + '"' + (index === 0 ? " checked" : "") + '>' +
    postImage("radio-active.svg", 'class="radio-on"') + postImage("radio-empty.svg", 'class="radio-off"') +
    '<span><strong>' + safe(center) + '</strong>' + (project.addresses?.[center] ? '<small>' +
    safe(project.addresses[center]) + '</small>' : '') + '</span></label>').join("");
  return '<article class="match-detail match-enrollment"><div class="match-detail-header"><div><h1>' + safe(project.title) + '</h1>' +
    renderMatchTags(project, true) + '</div>' + renderMatchRing(project, true) + '</div>' + renderMatchSummary(project) +
    '<h2 class="match-center-heading">开展中心：</h2><div class="match-centers">' + centers + '</div></article>';
}
function matchBadge(app) {
  return '<span class="match-badge match-state-' + app.status + '">' + statuses[app.status].label + '</span>';
}
function renderApps() {
  const filter = route.filter || "all";
  const statusOrder = {supplement:0, review:1, enrolled:2, notPassed:3};
  const ordered = state.apps.filter((app) => filter === "all" || app.status === filter);
  ordered.sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);
  const cards = ordered.map((app) => {
    const project = projectById(app.project);
    return button('<div class="row"><h3>' + safe(project.title) + '</h3>' + matchBadge(app) + '</div>' +
      renderMatchTags(project) + '<p><b>项目介绍：</b>' + safe(project.summary) + '</p><p class="center-label"><b>报名中心：</b>' +
      safe(app.center) + '</p>', "application", "match-card match-apps-card", 'data-id="' + appKey(app) + '"');
  }).join("");
  return '<div class="match-card-list match-apps-list">' +
    (cards || '<p class="match-empty">暂无报名记录</p>') + '</div>';
}
const feedbackContent = {
  review:["review", "您已完成项目报名，审核中", "研究团队审核后将尽快与您联系"],
  supplement:["supplement", "材料待补充", "请补充相关材料"],
  enrolled:["enrolled", "您的报名申请已通过", "感谢您的参与"],
  notPassed:["not-passed", "申请未通过", "您不符合该项目条件，申请未通过"],
};
function renderMatchFeedback(app, onSupplementPage = false) {
  const [icon, title, explanation] = feedbackContent[app.status];
  const asset = onSupplementPage ? "supplement-notice" : icon;
  const description = app.status === "notPassed" ? explanation : app.feedback || explanation;
  const reviewNote = app.status === "notPassed" && app.feedback ? '<p>审核说明：' + safe(app.feedback) + '</p>' : "";
  return '<section class="match-feedback match-state-' + app.status + '">' + '<span class="symbol">' + postImage(asset + ".svg") +
    '</span><div class="body"><strong>' + title + '</strong><p>' + safe(description) + '</p>' + reviewNote +
    (!onSupplementPage && app.status === "supplement" ? button("补充资料", "supplement", "match-outline", 'data-id="' + appKey(app) + '"') : '') +
    '</div></section>';
}
function renderApplication(id) {
  const app = applicationByKey(id);
  const project = projectById(app.project);
  return '<article class="match-detail match-record"><div class="match-record-heading">' +
    '<div class="match-detail-header"><h1>' + safe(project.title) + '</h1>' + matchBadge(app) + '</div>' +
    renderMatchTags(project) + '</div>' + renderMatchFeedback(app) + renderMatchSummary(project, app) + '</article>';
}
function renderMatchSupplement() {
  const app = applicationByKey(route.application);
  const files = state.supplementDrafts[route.application] || [];
  const thumbnails = files.map((file) => '<div class="figma-file-thumb">' +
    button(postImage("supplement-photo.png", 'class="photo"'), "match-preview-file", "figma-file-open",
      'data-id="' + safe(file.id) + '" aria-label="查看大图 ' + safe(file.name) + '"') +
    button(postImage("supplement-close.svg"), "match-remove-file", "figma-file-remove",
      'data-id="' + safe(file.id) + '" aria-label="移除 ' + safe(file.name) + '"') + '</div>').join("");
  return '<article class="match-supplement">' + renderMatchFeedback(app, true) +
    '<section class="figma-upload-files"><h2 class="figma-section-title">补充资料</h2>' +
    (files.length ? '<div class="figma-file-grid">' + thumbnails + (files.length < uploadLimit ?
      button(postImage("supplement-add.svg"), "match-add-file", "figma-file-add", 'aria-label="添加文件"') : '') + '</div>' :
      button('<strong>+ 点击添加文件</strong><small>支持 PDF / 图片，单张不超过 15MB</small>', "match-add-file", "figma-file-empty")) +
    '<p class="figma-upload-tip">' + postImage("supplement-info.svg") + '请确保资料完整、清晰，便于准确识别</p></section></article>';
}
function newSupplementFile(index) {
  const id = globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random();
  return {id, name:"补充病历 " + (index + 1) + ".jpg"};
}

function openSheet(title, content) {
  sheet.classList.remove("permission-example", "scan-image-viewer", "rematch-dialog", "region-dialog");
  sheet.innerHTML = '<div class="row"><h2 id="sheet-title">' + title +
    '</h2><button type="button" class="close" data-action="close" aria-label="关闭">×</button></div>' + content;
  if (!sheet.open) sheet.showModal();
}
function showRegionPicker() {
  const current = Object.hasOwn(regions, state.region) ? state.region : "all";
  sheet.classList.remove("permission-example", "scan-image-viewer", "rematch-dialog");
  sheet.classList.add("region-dialog");
  positionPhoneDialog();
  sheet.innerHTML = '<div class="region-header"><h2 id="sheet-title">选择地区</h2>' +
    button(postImage("region-close.svg"), "close", "", 'aria-label="关闭"') + '</div>' +
    '<div class="region-options" role="radiogroup" aria-labelledby="sheet-title">' +
    Object.entries(regions).map(([id, region]) => button(region.label, "select-region", "region-option",
      'data-id="' + id + '" role="radio" aria-checked="' + (id === current) + '"')).join("") + '</div>';
  if (!sheet.open) sheet.showModal();
  sheet.querySelector('[aria-checked="true"]')?.focus({preventScroll:true});
}
function positionPhoneDialog() {
  const screen = view.parentElement.getBoundingClientRect();
  sheet.style.setProperty("--phone-dialog-left", screen.left + "px");
  sheet.style.setProperty("--phone-dialog-width", screen.width + "px");
  const viewportHeight = document.documentElement.clientHeight;
  sheet.style.setProperty("--phone-dialog-center", viewportHeight - (screen.top + screen.bottom) / 2 + "px");
  sheet.style.setProperty("--phone-dialog-bottom", Math.max(0, viewportHeight - screen.bottom) + "px");
  const visibleHeight = Math.min(viewportHeight, screen.bottom) - Math.max(0, screen.top);
  sheet.style.setProperty("--phone-dialog-height", Math.max(0, visibleHeight) + "px");
}
function showPermissionExample() {
  sheet.classList.remove("scan-image-viewer", "rematch-dialog", "region-dialog");
  sheet.classList.add("permission-example");
  positionPhoneDialog();
  sheet.innerHTML = '<div class="permission-app"><span class="permission-icon" aria-hidden="true">联</span>' +
    '<strong>联盟临床试验招募平台</strong>' + figmaImage("permission-info.svg", 'class="permission-info"') + '</div>' +
    '<h2 id="sheet-title">申请获取并验证你的手机号</h2><p class="permission-explanation">用于联系用户</p>' +
    '<div class="permission-actions">' +
    button('<span>158****9330</span><small>微信绑定号码</small>', "allow-permission", "permission-number") +
    button("不允许", "close", "permission-deny") + '</div>' +
    button("使用其他号码", "permission-other", "permission-other");
  if (!sheet.open) sheet.showModal();
  sheet.querySelector(".permission-deny")?.focus({preventScroll:true});
}
function showOtherPermissionNumber() {
  sheet.innerHTML = '<h2 id="sheet-title">使用其他号码</h2><p class="permission-explanation">请使用演示号码预览授权流程。</p>' +
    '<form class="permission-other-form" data-form="permission-other">' +
    '<label>演示手机号<input name="phone" type="tel" inputmode="numeric" pattern="1[0-9]{10}" maxlength="11" required></label>' +
    '<button type="submit" class="permission-number">确认</button></form>' +
    button("返回", "show-permission", "permission-other");
  sheet.querySelector("input")?.focus();
}
function showFileImage(file, photo) {
  if (!file) return;
  sheet.classList.remove("permission-example", "rematch-dialog", "region-dialog");
  sheet.classList.add("scan-image-viewer");
  positionPhoneDialog();
  sheet.innerHTML = '<div class="scan-image-header"><h2 id="sheet-title">' + safe(file.name) + '</h2>' +
    button("×", "close", "scan-image-close", 'aria-label="关闭大图"') + '</div>' +
    photo;
  if (!sheet.open) sheet.showModal();
}
function updatePhoneDialogPosition() {
  if (sheet.open && sheet.matches(".permission-example, .scan-image-viewer, .rematch-dialog, .region-dialog")) positionPhoneDialog();
}
window.addEventListener("resize", updatePhoneDialogPosition);
window.addEventListener("scroll", updatePhoneDialogPosition);

function uploadSheet(mode, id) {
  const category = categoryById(id);
  const app = mode === "supplement" ? applicationByKey(id) : null;
  const options = categories.map((item) => '<option value="' + item.id + '">' + item.label + '</option>').join("");
  const typeField = category ? '<input type="hidden" name="category" value="' + category.id + '">'
    : '<label class="field">归入资料分类<select name="category">' + options + '</select></label>';
  const buttonLabel = { upload:"保存到我的资料", quick:"保存资料", supplement:"提交中心复审" }[mode];
  openSheet(mode === "quick" ? "上传并重新匹配" : mode === "supplement" ? "补充报名材料" : "选择本地资料",
    '<form class="stack" data-form="upload" data-mode="' + mode + '" data-id="' + safe(id) + '">' +
    (app ? '<div class="notice warn"><p>' + safe(app.feedback) + '</p></div>' : '') +
    typeField + '<label class="field">选择文件<input type="file" name="files" multiple accept=".pdf,image/*"></label>' +
    '<p class="meta">演示仅保存文件名。可用示例文件体验，也可选择本地 PDF 或图片。</p>' +
    '<label class="center"><input type="checkbox" name="sample">使用示例文件</label><p class="form-note" role="alert"></p>' +
    '<button class="action full" type="submit">' + buttonLabel + '</button></form>');
}
function demoMenu() {
  if (previewFlow === "scan" && scanStages.includes(route.stage)) {
    const load = route.stage === "upload" ? button("载入示例病历", "scan-add") : "";
    if (load) openSheet("演示控制", '<div class="stack">' + load + '</div>');
    return;
  }
  openSheet("演示控制", '<div class="stack"><p class="muted">用示例数据体验扫码、AI 匹配与中心审核。</p>' +
    (state.visible || state.latest ? button("模拟再次进入小程序", "reopen") : "") +
    button("平台介绍", "show-intro") + button("载入三类示例资料", "seed") +
    (route.stage === "upload" || !route.stage && route.tab === "files" ? button("选择本地资料", "upload") : "") +
    (!route.stage && !route.project && !route.application && route.tab === "match" && state.visible && !state.job && !state.latest ?
      button("上传资料后重新匹配", "quick") : "") +
    button("模拟管理平台审核", "review-menu", "secondary", state.apps.some((app) => app.status === "review") ? "" : "disabled") +
    ((state.latest || state.visible) && !state.job ? button("打开匹配完成通知", "notify") : "") + '</div>');
}
function reviewMenu() {
  const pending = state.apps.filter((app) => app.status === "review");
  if (!pending.length) return demoMenu();
  openSheet("模拟管理平台审核", '<div class="stack">' + pending.map((app) =>
    button(projectById(app.project).title, "review", "secondary", 'data-id="' + appKey(app) + '"')).join("") + '</div>');
}
function reviewSheet(id) {
  const project = projectById(applicationByKey(id).project);
  openSheet("模拟审核 · " + project.title,
    '<form class="stack" data-form="review" data-id="' + id + '"><label class="field">审核结果<select name="status">' +
    '<option value="enrolled">通过</option><option value="supplement">驳回，需补材料</option><option value="notPassed">未通过</option>' +
    '</select></label><label class="field">中心反馈（驳回时必填）<textarea name="feedback" maxlength="300"></textarea></label>' +
    button("填入示例补充要求", "sample-feedback", "textbtn", 'data-id="' + id + '"') + '<p class="form-note" role="alert"></p>' +
    '<button class="action full" type="submit">发送审核结果</button></form>');
}
function confirmRematch() {
  if (state.job) return;
  const description = "将根据您最新的病历资料重新匹配，大概需要10分钟，期间不影响您的使用，匹配完成后会进行通知。";
  openPhoneConfirmation("是否重新匹配？", description, "重新匹配", "start-rematch",
    state.files.length ? "" : "disabled");
}
function openPhoneConfirmation(title, description, label, action, attributes) {
  sheet.classList.remove("permission-example", "scan-image-viewer", "region-dialog");
  sheet.classList.add("rematch-dialog");
  positionPhoneDialog();
  sheet.innerHTML = '<h2 id="sheet-title">' + safe(title) + '</h2>' +
    (description ? '<p>' + safe(description) + '</p>' : '') +
    '<div class="rematch-confirm-actions">' + button("取消", "close", "rematch-cancel") +
    button(label, action, "rematch-confirm", attributes) + '</div>';
  if (!sheet.open) sheet.showModal();
  sheet.querySelector(".rematch-cancel")?.focus();
}
function startMatch() {
  if (state.job) return;
  if (!state.files.length) return flash("请先添加病历资料");
  sheet.close();
  state.round += 1;
  state.latest = null;
  state.job = { round: state.round, due: Date.now() + 4500 };
  save();
  if (route.tab === "files" && !route.stage) render();
  else navigate("match", state.visible ? {} : {stage:"receipt"});
  queueMatch();
}
function queueMatch() {
  if (!state.job) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!state.job) return;
    const round = state.job.round;
    const ids = round === 1 ? ["egfr", "lung", "solid"] : round % 2 === 0 ? ["target", "lung"] : ["egfr", "target", "solid"];
    const result = { ids, time: Date.now() };
    if (state.visible) state.latest = result;
    else state.visible = result;
    state.job = null;
    save();
    if (!route.project && !route.application && ["match", "files"].includes(route.tab)) render();
    flash("匹配已完成");
  }, Math.max(0, state.job.due - Date.now()));
}
function openNotificationResult() {
  if (!state.visible && !state.latest && !state.job) {
    const empty = state.files.length === 0;
    seedFiles();
    if (empty) addFiles(["门诊复查病历.jpg"], "record");
    state.round = 1;
    state.visible = {ids:["egfr", "lung", "solid"], time:Date.now()};
    save();
  }
  if (state.visible || state.latest) seedMatchApplications();
  sheet.close();
  navigate("match", state.visible ? {} : {stage:"receipt"});
}
function seedFiles() {
  categories.forEach((category) => {
    if (!state.files.some((file) => file.category === category.id)) addFiles([category.sample], category.id);
  });
}
function showLatest() {
  if (!state.latest) return;
  state.visible = state.latest;
  state.latest = null;
  save();
  render();
}
function addFiles(names, category, project = "") {
  const files = names.map((name) => ({
    id: globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random(),
    name, category, project,
  }));
  state.files.push(...files);
  return files;
}
function submitUpload(form) {
  const values = new FormData(form);
  const { mode, id } = form.dataset;
  const category = values.get("category");
  const selected = values.getAll("files").filter((file) => file.name);
  const error = form.querySelector(".form-note");
  if (selected.some((file) => !/\.pdf$/i.test(file.name) && !file.type.startsWith("image/"))) {
    error.textContent = "请选择 PDF 或图片。";
    return;
  }
  const names = selected.map((file) => file.name);
  if (values.get("sample")) names.push(mode === "supplement" ? "中心审核补充材料.pdf" : categoryById(category).sample);
  if (!names.length) {
    error.textContent = "请选择文件，或使用示例文件。";
    return;
  }
  const existingCount = state.files.filter((file) => file.category === category).length;
  if (mode !== "supplement" && existingCount + names.length > uploadLimit) {
    error.textContent = "该类别最多添加 10 份资料。";
    return;
  }
  const app = mode === "supplement" ? applicationByKey(id) : null;
  if (mode === "supplement" && app?.status !== "supplement") return;
  const files = addFiles(names, category, app?.project);
  if (app) {
    app.attachments.push(...files.map((file) => file.id));
    app.feedback = "";
    app.status = "review";
    app.history.push({label:"已补交材料，等待复审", time:Date.now()});
  }
  save();
  if (mode === "quick") {
    render();
    confirmRematch();
  } else {
    sheet.close();
    render();
    flash(app ? "已提交复审，材料已合并到我的资料" : "资料已保存");
  }
}
function submitReview(form) {
  const app = applicationByKey(form.dataset.id);
  if (app?.status !== "review") return;
  const values = new FormData(form);
  const status = values.get("status");
  if (!["enrolled", "supplement", "notPassed"].includes(status)) return;
  const feedback = values.get("feedback").trim();
  if (status !== "enrolled" && !feedback) {
    form.querySelector(".form-note").textContent = "请填写驳回原因或需要补充的材料。";
    return;
  }
  app.status = status;
  app.feedback = feedback || "您的报名申请已通过，请留意后续联系。";
  app.history.push({label:status === "enrolled" ? "报名申请已通过" : statuses[status].label, time:Date.now()});
  save();
  sheet.close();
  render();
  flash("收到报名审核结果");
}
function enroll() {
  const project = projectById(route.project);
  const center = view.querySelector("input[name=center]:checked")?.value;
  if (!center) return flash("请先选择开展中心");
  if (applicationFor(project.id)) return;
  state.apps.unshift({
    project: project.id, center, status: "review", feedback: "", attachments: [],
    history: [{label:"提交报名", time:Date.now()}],
  });
  save();
  navigate(route.tab, {application:project.id, filter:route.filter});
  flash("报名成功");
}

function chooseFlow(flow, focusTab = false) {
  previewFlow = flow;
  sheet.close();
  for (const tab of get("preview-tabs").querySelectorAll('[role="tab"]')) {
    const selected = tab.dataset.id === flow;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  get("preview-panel").setAttribute("aria-labelledby", "preview-" + flow);
  navigate("match", {stage:flow});
  if (focusTab) get("preview-" + flow).focus();
}

const actions = {
  tab: (id) => navigate(id),
  files: () => navigate("files"),
  "pending-supplements": () => {
    const pending = pendingSupplementApplications();
    if (pending.length === 1) actions.application(appKey(pending[0]));
    else if (pending.length > 1) navigate("apps", {filter:"supplement"});
  },
  "first-upload": () => navigate("match", {stage:state.scanSubmitted ? "scan-home" : "upload"}),
  matches: () => navigate("match"),
  back: () => {
    if (route.stage) {
      if (route.returnTo) navigate(route.returnTo.tab, route.returnTo);
      else navigate("match", {stage:route.stage === "upload" && state.doctor ? "intro" : previewFlow});
    } else {
      navigate(route.tab === "files" && !route.project && !route.application ? "match" :
        route.tab === "apps" && !route.application ? "match" : route.tab, {filter:route.filter});
    }
  },
  project: (id) => {
    const app = applicationFor(id);
    navigate(route.tab, app ? {application:appKey(app), filter:route.filter} : {project:id, filter:route.filter});
  },
  application: (id) => navigate(route.tab, {application:id, filter:route.filter}),
  "match-filter": (filter) => { route.filter = filter; render(); },
  "open-region": showRegionPicker,
  "select-region": (id) => {
    if (!Object.hasOwn(regions, id)) return;
    state.region = id;
    state.regionTouched = true;
    save();
    sheet.close();
    render();
    view.querySelector(".match-region-toggle")?.focus({preventScroll:true});
  },
  "match-about": () => {
    sheet.close();
    navigate(route.tab, {stage:"match-about", returnTo:route});
  },
  demo: demoMenu,
  close: () => sheet.close(),
  "choose-flow": (id) => chooseFlow(id, true),
  scan: () => navigate("match", {stage:"scan"}),
  "scan-code": () => {
    navigate("match", {stage:state.scanSubmitted ? "scan-home" : "intro"});
    if (!state.doctor && !state.scanSubmitted) showPermissionExample();
  },
  "scan-add": () => {
    if (state.scanFiles.length >= uploadLimit) return;
    const id = globalThis.crypto?.randomUUID?.() ?? Date.now() + "-" + Math.random();
    state.scanFiles.push({id, name:"病历资料 " + (state.scanFiles.length + 1) + ".jpg"});
    sheet.close();
    save();
    render();
  },
  "scan-preview": (id) => showFileImage(state.scanFiles.find((item) => item.id === id),
    figmaImage("upload-sample.png", 'class="scan-image-original"')),
  "scan-remove": (id) => {
    state.scanFiles = state.scanFiles.filter((file) => file.id !== id);
    save();
    render();
  },
  "scan-submit": () => {
    if (route.stage !== "upload" || state.scanSubmitted) return;
    if (!state.scanFiles.length) {
      flash("请先添加病历资料");
      return;
    }
    state.scanSubmitted = true;
    save();
    navigate("match", {stage:"receipt"});
  },
  "scan-return": () => navigate("match", {stage:"scan-home"}),
  "show-permission": showPermissionExample,
  "permission-other": showOtherPermissionNumber,
  "allow-permission": () => {
    state.doctor = true;
    save();
    sheet.close();
    render();
    view.focus({preventScroll:true});
  },
  reopen: () => { sheet.close(); navigate("match"); },
  "show-intro": () => {
    sheet.close();
    if (state.visible && !route.stage) actions["match-about"]();
    else if (route.stage !== "intro" && route.stage !== "match-about") navigate(route.tab, {stage:"intro", returnTo:route});
  },
  notify: () => chooseFlow("notify"),
  "open-notify": openNotificationResult,
  seed: () => {
    seedFiles();
    save();
    sheet.close();
    navigate(state.visible ? "files" : "match",
      state.visible ? {} : {stage:state.job ? "receipt" : "upload"});
    flash("示例资料已准备好");
  },
  "add-file": (id) => {
    const category = categoryById(id);
    if (state.files.filter((file) => file.category === id).length >= uploadLimit) return;
    addFiles([category.sample], id);
    save();
    render();
  },
  "library-preview": (id) => {
    const file = state.files.find((item) => item.id === id);
    if (file && libraryHasPhoto(file)) showFileImage(file, postImage("supplement-photo.png", 'class="scan-image-original"'));
  },
  "remove-file": (id) => {
    const file = state.files.find((item) => item.id === id);
    if (!file) return;
    openPhoneConfirmation("确认删除资料？", "", "删除", "confirm-remove-file",
      'data-id="' + safe(id) + '"');
  },
  "confirm-remove-file": (id) => {
    state.files = state.files.filter((file) => file.id !== id);
    for (const app of state.apps) {
      app.attachments = app.attachments.filter((fileId) => fileId !== id);
    }
    save();
    sheet.close();
    render();
  },
  upload: () => uploadSheet("upload", ""),
  quick: () => uploadSheet("quick", ""),
  supplement: (id) => {
    if (applicationByKey(id)?.status !== "supplement") return;
    if (!state.supplementDrafts[id]) {
      state.supplementDrafts[id] = Array.from({length:4}, (_, index) => newSupplementFile(index));
      save();
    }
    navigate(route.tab, {stage:"match-supplement", application:id, returnTo:route});
  },
  "match-add-file": () => {
    const draft = state.supplementDrafts[route.application];
    if (draft.length >= uploadLimit) return;
    draft.push(newSupplementFile(draft.length));
    save();
    render();
  },
  "match-remove-file": (id) => {
    state.supplementDrafts[route.application] = state.supplementDrafts[route.application].filter((file) => file.id !== id);
    save();
    render();
  },
  "match-preview-file": (id) => showFileImage(state.supplementDrafts[route.application].find((file) => file.id === id),
    postImage("supplement-photo.png", 'class="scan-image-original"')),
  "match-submit-supplement": () => {
    const app = applicationByKey(route.application);
    const draft = state.supplementDrafts[route.application];
    if (app?.status !== "supplement") return;
    if (!draft.length) return flash("请先添加补充资料");
    const files = addFiles(draft.map((file) => file.name), "exam", app.project);
    app.attachments.push(...files.map((file) => file.id));
    app.status = "review";
    app.feedback = "";
    app.history.push({label:"补充材料", time:Date.now()});
    delete state.supplementDrafts[route.application];
    save();
    navigate(route.returnTo.tab, route.returnTo);
    flash("已提交复审，材料已合并到我的资料");
  },
  "library-rematch": confirmRematch,
  "start-rematch": startMatch,
  "show-new": showLatest,
  notification: openNotificationResult,
  enroll,
  "review-menu": reviewMenu,
  review: reviewSheet,
  "sample-feedback": (id) => {
    sheet.querySelector("textarea").value = projectById(applicationByKey(id).project).request;
    sheet.querySelector("select").value = "supplement";
  },
  reset: () => {
    clearTimeout(timer);
    state = initialState();
    save();
    chooseFlow(previewFlow, true);
  },
};
document.addEventListener("click", (event) => {
  const control = event.target.closest("[data-action]");
  if (control) {
    if (!control.disabled) actions[control.dataset.action]?.(control.dataset.id);
    return;
  }
  const result = event.target.closest("[data-result-project]");
  if (result) actions.project(result.dataset.resultProject);
});
get("preview-tabs").addEventListener("keydown", (event) => {
  const destinations = {ArrowLeft:previewFlow === "scan" ? "notify" : "scan",
    ArrowRight:previewFlow === "scan" ? "notify" : "scan", Home:"scan", End:"notify"};
  if (!destinations[event.key]) return;
  event.preventDefault();
  chooseFlow(destinations[event.key], true);
});
sheet.addEventListener("submit", (event) => {
  event.preventDefault();
  if (event.target.dataset.form === "upload") submitUpload(event.target);
  if (event.target.dataset.form === "review") submitReview(event.target);
  if (event.target.dataset.form === "permission-other") actions["allow-permission"]();
});
if (state.matchFixturesLoaded) seedMatchApplications();
render();
queueMatch();
