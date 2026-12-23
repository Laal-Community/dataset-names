(() => {
  "use strict";
  const cfg = window.DATASET_CONFIG;
  const I18N = window.LAAL_I18N;
  const t = I18N.t, num = I18N.num;
  const localized = key => cfg.i18n?.[I18N.lang]?.[key] || cfg[key];
  const $ = (id) => document.getElementById(id);
  const state = { manifest:null, records:[], fields:[], page:1, query:"", activeLang:"javascript", loading:false };
  const baseUrl = new URL("./", location.href).href;
  const repoName = (cfg.repository || "").split("/").filter(Boolean).pop() || "ProjectName";
  const publicBase = new URL(`${repoName}/`, cfg.publicBaseUrl || "https://laal-community.github.io").href;
  const apiUrl = new URL(cfg.dataUrl, publicBase).href;
  const examples = {
    javascript: `const response = await fetch("${apiUrl}");
const data = await response.json();
console.log(data.${cfg.recordsKey});`,
    typescript: `type Dataset = { ${cfg.recordsKey}: Record<string, unknown>[] };
const response = await fetch("${apiUrl}");
const data: Dataset = await response.json();
console.log(data.${cfg.recordsKey});`,
    python: `import json
from urllib.request import urlopen

with urlopen("${apiUrl}") as response:
    data = json.load(response)
print(data["${cfg.recordsKey}"])`,
    php: `<?php
$data = json_decode(file_get_contents("${apiUrl}"), true);
print_r($data["${cfg.recordsKey}"]);`,
    java: `var url = java.net.URI.create("${apiUrl}");
var client = java.net.http.HttpClient.newHttpClient();
var request = java.net.http.HttpRequest.newBuilder(url).build();
var body = client.send(request, java.net.http.HttpResponse.BodyHandlers.ofString()).body();
System.out.println(new com.fasterxml.jackson.databind.ObjectMapper().readTree(body).get("${cfg.recordsKey}"));`,
    csharp: `using var client = new HttpClient();
var json = await client.GetStringAsync("${apiUrl}");
using var data = JsonDocument.Parse(json);
Console.WriteLine(data.RootElement.GetProperty("${cfg.recordsKey}"));`,
    go: `response, _ := http.Get("${apiUrl}")
defer response.Body.Close()
var data map[string]any
json.NewDecoder(response.Body).Decode(&data)
fmt.Println(data["${cfg.recordsKey}"])`,
    ruby: `require "open-uri"
require "json"

data = JSON.parse(URI.open("${apiUrl}").read)
puts data["${cfg.recordsKey}"]`,
    curl: `curl -L "${apiUrl}"`
  };
  const flatten = (obj, prefix="") => Object.entries(obj || {}).flatMap(([k,v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === "object" && !Array.isArray(v) ? flatten(v,key) : [[key,v]];
  });
  const getPath = (obj, path) => path.split(".").reduce((v,k) => v == null ? "" : v[k], obj);
  const display = (value) => value == null ? "—" : typeof value === "object" ? Object.values(value).join(" / ") : String(value);
  const escapeHtml = (v) => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const labelFor = key => cfg.i18n?.[I18N.lang]?.fields?.[key] || cfg.fields?.[key]?.label || key;
  const fieldLabel = path => { const [key,sub]=path.split("."); return sub ? `${labelFor(key)} (${sub})` : labelFor(key); };
  const notify = msg => {
    $("toast").textContent=msg; $("toast").classList.add("show");
    setTimeout(()=>$("toast").classList.remove("show"),1800);
  };
  const copyText = async value => {
    try { await navigator.clipboard.writeText(value); notify(t("کاپی شد")); }
    catch { notify(t("کاپی خودکار در این مرورگر ممکن نیست")); }
  };
  const currentPageRows = () => {
    const q=state.query.trim().toLocaleLowerCase();
    return state.records.filter(row=>!q || flatten(row).some(([,v])=>display(v).toLocaleLowerCase().includes(q)));
  };
  const selectedFields = () => state.fields.filter(f=>f.visible);
  const renderTable = () => {
    const rows=currentPageRows(), fields=selectedFields();
    $("tableHead").innerHTML=`<tr>${fields.map(f=>`<th>${escapeHtml(f.label)}</th>`).join("")}</tr>`;
    $("tableBody").innerHTML=rows.map(row=>`<tr>${fields.map(f=>`<td>${escapeHtml(display(getPath(row,f.key)))}</td>`).join("")}</tr>`).join("");
    $("emptyState").classList.toggle("hidden",rows.length!==0);
    $("shownCount").textContent=t("{n} نتیجه در صفحه فعلی",{n:num(rows.length)});
    const total=state.manifest?.count||0, pages=state.manifest?.pages?.length||1;
    $("tableSummary").textContent=t("{n} رکورد در این صفحه",{n:num(rows.length)});
    $("pageInfo").textContent=t("مجموع {n} رکورد",{n:num(total)});
    $("pageNumber").textContent=t("{a} از {b}",{a:num(state.page),b:num(pages)});
    $("prevPage").disabled=state.page<=1 || state.loading;
    $("nextPage").disabled=state.page>=pages || state.loading;
  };
  const renderFieldControls = () => {
    $("fieldControls").innerHTML=state.fields.map((f,i)=>`<label class="field-option"><input type="checkbox" data-field="${i}" ${f.visible?"checked":""}><span>${escapeHtml(f.key)}</span><input type="text" data-label="${i}" aria-label="${escapeHtml(t("نام نمایشی"))}" value="${escapeHtml(f.label)}"></label>`).join("");
  };
  const download = async format => {
    const button=$("confirmExport");
    button.disabled=true;button.textContent=t("در حال آماده‌سازی…");
    try {
      const pages=state.manifest.pages||[];
      const allRecords=[];
      for(const page of pages){
        const response=await fetch(new URL(page.url,baseUrl));
        if(!response.ok)throw new Error("Could not fetch a dataset chunk");
        const chunk=await response.json();
        allRecords.push(...(Array.isArray(chunk)?chunk:(chunk[cfg.recordsKey]||[])));
      }
      const q=state.query.trim().toLocaleLowerCase();
      const matching=q?allRecords.filter(row=>flatten(row).some(([,v])=>display(v).toLocaleLowerCase().includes(q))):allRecords;
      const fields=selectedFields();
      const rows=matching.map(row=>Object.fromEntries(fields.map(f=>[f.label,getPath(row,f.key)])));
      const labels=fields.map(f=>f.label);
      let content,mime,ext;
      if(format==="json"){
        content=JSON.stringify({
          dataset:cfg.id,
          updatedAt:state.manifest.updatedAt,
          count:rows.length,
          fields:labels,
          records:rows
        },null,2);
        mime="application/json;charset=utf-8";ext="json";
      } else {
        const delimiter=format==="csv"?",":"\t";
        const cell=v=>`"${String(v??"").replace(/"/g,'""')}"`;
        content=[labels.map(cell).join(delimiter),...rows.map(r=>labels.map(f=>cell(typeof r[f]==="object"?JSON.stringify(r[f]):r[f])).join(delimiter))].join("\r\n");
        mime=`text/${format};charset=utf-8`;ext=format;
        if(format==="csv")content="\uFEFF"+content;
      }
      const blob=new Blob([content],{type:mime}),url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download=`${cfg.id}.${ext}`;a.click();URL.revokeObjectURL(url);
      $("exportPanel").classList.add("hidden");
      notify(t("{n} رکورد دریافت شد",{n:num(rows.length)}));
    } catch(error) {
      console.error(error);notify(t("ساخت فایل ناموفق بود"));
    } finally {
      button.disabled=false;button.textContent=t("ذخیره فایل");
    }
  };
  const loadPage = async page => {
    const pages=state.manifest.pages||[];
    if(page<1||page>pages.length||state.loading)return;
    state.loading=true;state.page=page;renderTable();
    try{
      const response=await fetch(new URL(pages[page-1].url,baseUrl));
      if(!response.ok)throw new Error("Could not load page data");
      const data=await response.json();
      state.records=Array.isArray(data)?data:(data[cfg.recordsKey]||[]);
      state.loading=false;renderTable();
    }catch(error){
      state.loading=false;notify(t("بارگذاری این صفحه ناموفق بود"));console.error(error);renderTable();
    }
  };
  const languageNames = { javascript: ["JavaScript", "JS"], typescript: ["TypeScript", "TS"], python: ["Python", "Py"], php: ["PHP", "PHP"], java: ["Java", "Java"], csharp: ["C#", "C#"], go: ["Go", "Go"], ruby: ["Ruby", "Rb"], curl: ["cURL", "$ "] };
  const showExample = lang => {
    if (!examples[lang]) return;
    state.activeLang=lang;
    $("languageName").textContent=languageNames[lang][0];
    $("languageIcon").textContent=languageNames[lang][1];
    $("codeExample").textContent=examples[lang];
    document.querySelectorAll(".select-option").forEach(option => {
      const active=option.dataset.lang===lang;
      option.classList.toggle("active",active);
      option.setAttribute("aria-selected",String(active));
    });
    $("languageTrigger").setAttribute("aria-expanded","false");
    $("languageMenu").classList.add("hidden");
  };
  const applyMeta = () => {
    $("datasetTitle").textContent=localized("title");
    document.title=`${localized("title")} — Laal Community`;
    $("datasetDescription").textContent=localized("description");
  };
  const applyCounts = () => {
    if(!state.manifest)return;
    $("updatedAt").textContent=t("به‌روزرسانی: {d}",{d:state.manifest.updatedAt||t("نامشخص")});
    $("recordCount").textContent=t("{n} رکورد",{n:num(state.manifest.count)});
  };
  document.addEventListener("laal:lang",()=>{
    applyMeta();applyCounts();
    state.fields.forEach(f=>{f.label=fieldLabel(f.key);});
    if(state.manifest){renderFieldControls();renderTable();}
    if(!$("confirmExport").disabled)$("confirmExport").textContent=t("ذخیره فایل");
  });
  const load = async () => {
    Object.entries(cfg.theme||{}).forEach(([k,v])=>document.documentElement.style.setProperty("--"+({"background":"bg","accentSoft":"accent-soft","line":"line","surface":"surface","ink":"ink","muted":"muted","accent":"accent","code":"code"}[k]||k),v));
    $("datasetId").textContent=cfg.id.toUpperCase();
    applyMeta();
    $("repoLink").href=cfg.repository;$("sourceLink").href=cfg.repository;
    $("apiUrl").textContent=apiUrl;$("jsonLink").href=apiUrl;
    const response=await fetch(cfg.manifestUrl);
    if(!response.ok)throw new Error("Could not load dataset manifest");
    state.manifest=await response.json();
    applyCounts();
    // Use field definitions from config. A single record is fetched only when its page is requested.
    const firstPage=state.manifest.pages?.[0];
    if(!firstPage)throw new Error("No data pages configured");
    const firstResponse=await fetch(new URL(firstPage.url,baseUrl));
    const firstData=await firstResponse.json();
    const firstRecord=Array.isArray(firstData)?firstData[0]:(firstData[cfg.recordsKey]||[])[0];
    state.fields=Object.keys(firstRecord||{}).flatMap(key=>{
      const value=firstRecord[key];
      if(value&&typeof value==="object"&&!Array.isArray(value))return Object.keys(value).map(sub=>({key:`${key}.${sub}`,label:fieldLabel(`${key}.${sub}`),visible:cfg.fields?.[key]?.visible!==false}));
      return [{key,label:labelFor(key),visible:cfg.fields?.[key]?.visible!==false}];
    });
    renderFieldControls();
    // Reuse the already fetched first chunk rather than downloading it twice.
    state.records=Array.isArray(firstData)?firstData:(firstData[cfg.recordsKey]||[]);
    state.page=1;state.loading=false;renderTable();showExample("javascript");
  };
  $("searchInput").addEventListener("input",e=>{state.query=e.target.value;renderTable();});
  $("fieldsToggle").addEventListener("click",()=>$("fieldPanel").classList.toggle("hidden"));
  $("resetFields").addEventListener("click",()=>{state.fields.forEach(f=>{f.label=fieldLabel(f.key);f.visible=cfg.fields?.[f.key.split(".")[0]]?.visible!==false;});renderFieldControls();});
  $("applyFields").addEventListener("click",()=>{
    state.fields.forEach((f,i)=>{f.visible=document.querySelector(`[data-field="${i}"]`).checked;f.label=document.querySelector(`[data-label="${i}"]`).value.trim()||f.key;});
    renderTable();$("fieldPanel").classList.add("hidden");notify(t("تغییرات فیلدها اعمال شد"));
  });
  const exportModal=$("exportPanel");
  const closeExport=()=>exportModal.classList.add("hidden");
  $("downloadButton").addEventListener("click",()=>exportModal.classList.remove("hidden"));
  $("closeExport").addEventListener("click",closeExport);
  $("cancelExport").addEventListener("click",closeExport);
  exportModal.addEventListener("click",e=>{if(e.target===exportModal)closeExport();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!exportModal.classList.contains("hidden"))closeExport();});
  $("confirmExport").addEventListener("click",()=>download($("exportFormat").value));
  $("prevPage").addEventListener("click",()=>loadPage(state.page-1));
  $("nextPage").addEventListener("click",()=>loadPage(state.page+1));
  const languageMenu=$("languageMenu"), languageTrigger=$("languageTrigger");
  languageTrigger.addEventListener("click",()=>{
    const open=languageMenu.classList.contains("hidden");
    languageMenu.classList.toggle("hidden",!open);
    languageTrigger.setAttribute("aria-expanded",String(open));
  });
  document.querySelectorAll(".select-option").forEach(option=>option.addEventListener("click",()=>showExample(option.dataset.lang)));
  document.addEventListener("click",e=>{
    if(!$("languageSelect").contains(e.target)){languageMenu.classList.add("hidden");languageTrigger.setAttribute("aria-expanded","false");}
  });
  languageTrigger.addEventListener("keydown",e=>{
    if(e.key==="Escape"){languageMenu.classList.add("hidden");languageTrigger.setAttribute("aria-expanded","false");}
    if(e.key==="ArrowDown"){e.preventDefault();languageMenu.classList.remove("hidden");languageTrigger.setAttribute("aria-expanded","true");languageMenu.querySelector(".select-option").focus();}
  });
  languageMenu.addEventListener("keydown",e=>{
    const options=[...languageMenu.querySelectorAll(".select-option")], index=options.indexOf(document.activeElement);
    if(e.key==="Escape"){showExample(state.activeLang);languageTrigger.focus();}
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();options[(index+(e.key==="ArrowDown"?1:-1)+options.length)%options.length].focus();}
  });
  document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",()=>copyText($(b.dataset.copy).textContent)));
  $("copyCode").addEventListener("click",()=>copyText($("codeExample").textContent));
  I18N.init();
  load().catch(err=>{console.error(err);$("datasetTitle").textContent=t("بارگذاری دیتاست ناموفق بود");$("datasetDescription").textContent=t("آدرس فایل داده و تنظیمات config.js را بررسی کنید.");});
})();