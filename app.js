const $=(id)=>document.getElementById(id);
const escapeHTML=(value)=>String(value).replace(/[&<>"']/g,(char)=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[char]));
const weights={"JavaScript":20,"Angular":20,"TypeScript":10,"React":10,"Node.js":7,"Express & REST APIs":7,"MongoDB":5,"HTML & CSS":5,"Testing":4,"Git":3,"Jira":3,"Gen AI":2,"UI Engineering & Security":7,"Clean Code":5,"SOLID":5,"SonarQube":5,"AWS":7,"SQL":7,"DSA":0,"Predict Output":0};
const ratings=[{name:"Perfect",score:100},{name:"Good",score:75},{name:"Partially correct",score:40},{name:"Not answered",score:0}];
const levels=["Beginner","Intermediate","Advanced"];
let theoryData={categories:{}};
let dsaData={levels:{}};
let predictData={levels:{}};
let asked=[];
let nextId=1;

async function loadJson(path){
 const response=await fetch(path,{cache:"no-store"});
 if(!response.ok)throw new Error(`Unable to load ${path}`);
 return response.json();
}

async function loadInterviewData(){
 try{
  [theoryData,dsaData,predictData]=await Promise.all([
   loadJson("theory-data.json"),loadJson("dsa-data.json"),loadJson("predict-output-data.json")
  ]);
 }catch(error){
  $("bankCount").textContent="JSON data could not be loaded";
  $("questionBank").innerHTML=`<p class="muted">Run this app through a local web server so JSON files can be loaded.</p>`;
 }
 renderAll();
}

function getTheoryQuestions(){
 const category=$("categoryFilter").value;
 const difficulty=$("difficultyFilter").value;
 const search=$("searchInput").value.trim().toLowerCase();
 const result=[];
 Object.entries(theoryData.categories).forEach(([categoryName,categoryLevels])=>{
  if(category!=="All"&&category!==categoryName)return;
  Object.entries(categoryLevels).forEach(([levelName,entries])=>{
   if(difficulty!=="All"&&difficulty!==levelName)return;
   entries.forEach(entry=>{
    if(entry.question.toLowerCase().includes(search))result.push({category:categoryName,difficulty:levelName,question:entry.question,answer:entry.answer});
   });
  });
 });
 return result;
}

function getDsaQuestions(){
 const difficulty=$("difficultyFilter").value;
 const search=$("searchInput").value.trim().toLowerCase();
 const result=[];
 Object.entries(dsaData.levels).forEach(([levelName,entries])=>{
  if(difficulty!=="All"&&difficulty!==levelName)return;
  entries.forEach(entry=>{if(entry.question.toLowerCase().includes(search))result.push({category:"DSA",difficulty:levelName,question:entry.question,code:entry.code,examples:entry.examples||[]});});
 });
 return result;
}

function getPredictQuestions(){
 const difficulty=$("difficultyFilter").value;
 const search=$("searchInput").value.trim().toLowerCase();
 const result=[];
 Object.entries(predictData.levels).forEach(([levelName,entries])=>{
  if(difficulty!=="All"&&difficulty!==levelName)return;
  entries.forEach(entry=>{if(entry.question.toLowerCase().includes(search))result.push({category:"Predict Output",difficulty:levelName,question:entry.question,code:entry.code,answer:entry.answer});});
 });
 return result;
}

function getQuestions(){
 const category=$("categoryFilter").value;
 const theory=category==="All"||category!=="DSA"&&category!=="Predict Output"?getTheoryQuestions():[];
 const dsa=category==="All"||category==="DSA"?getDsaQuestions():[];
 const predict=category==="All"||category==="Predict Output"?getPredictQuestions():[];
 return [...theory,...dsa,...predict];
}

function buildCategoryOptions(){
 const previous=$("categoryFilter").value||"All";
 const categories=["All",...Object.keys(theoryData.categories),"DSA","Predict Output"];
 $("categoryFilter").innerHTML=categories.map(category=>`<option value="${escapeHTML(category)}">${escapeHTML(category==="All"?"All technologies":category)}</option>`).join("");
 if(categories.includes(previous))$("categoryFilter").value=previous;
}

function copyText(text,button){
 const complete=async()=>{
  try{
   await navigator.clipboard.writeText(text);
  }catch(error){
   const area=document.createElement("textarea");area.value=text;document.body.appendChild(area);area.select();document.execCommand("copy");area.remove();
  }
  if(button){button.textContent="Copied!";setTimeout(()=>button.textContent=button.dataset.originalLabel||"Copy",1500);}
 };
 complete();
}

function renderBank(){
 const list=getQuestions();
 $("questionBank").innerHTML=list.length?list.map(q=>{
  const exists=asked.some(item=>item.category===q.category&&item.question===q.question);
  return `<article class="bank-item"><div class="qtext"><div class="meta">${escapeHTML(q.category)} · ${q.difficulty}</div>${escapeHTML(q.question)}</div><button class="btn ${exists?"":"btn-primary"}" data-add="${escapeHTML(q.category)}" data-difficulty="${escapeHTML(q.difficulty)}" data-question="${escapeHTML(q.question)}" ${exists?"disabled":""}>${exists?"Added":"+ Ask"}</button></article>`;
 }).join(""):`<p class="muted">No questions match these filters.</p>`;
 $("bankCount").textContent=`${list.length} shown`;
}

function expectedAnswer(q){
 if(q.category==="DSA"){
  const example=q.examples?.[0];
  const snippet=example?`${q.code}\n\n// Example input: ${example.input}\n// Expected output: ${example.output}`:q.code;
  return `<div class="answer-heading"><b>Candidate code snippet</b><button type="button" class="copy-btn" data-copy-text="${escapeHTML(snippet)}" data-original-label="Copy code">Copy code</button></div><pre>${escapeHTML(snippet)}</pre><p class="answer-note">No solution is shown.</p>`;
 }
 if(q.category==="Predict Output"){
  return `<div class="answer-heading"><b>Candidate code</b><button type="button" class="copy-btn" data-copy-text="${escapeHTML(q.code)}" data-original-label="Copy code">Copy code</button></div><pre>${escapeHTML(q.code)}</pre><div class="answer-heading"><b>Expected output and explanation</b><button type="button" class="copy-btn" data-copy-text="${escapeHTML(q.answer)}" data-original-label="Copy answer">Copy answer</button></div><pre>${escapeHTML(q.answer)}</pre>`;
 }
 return `<b>Expected answer / key points</b><p>${escapeHTML(q.answer||"No answer entry found.")}</p>`;
}

function addQuestion(category,difficulty,question){
 if(asked.some(item=>item.category===category&&item.question===question))return;
 const source=category==="DSA"?getDsaQuestions().find(item=>item.question===question):category==="Predict Output"?getPredictQuestions().find(item=>item.question===question):getTheoryQuestions().find(item=>item.question===question);
 if(!source)return;
 asked.push({id:nextId++,...source,rating:null});
 renderAll();
}

function renderAsked(){
 $("emptyState").classList.toggle("hidden",asked.length>0);
 $("askedQuestions").innerHTML=[...asked].reverse().map((q,index)=>`
  <article class="eval-card">
   <div class="eval-top"><span class="tag">${escapeHTML(q.category)} · ${q.difficulty}</span><button class="remove" title="Remove question" data-remove="${q.id}">×</button></div>
   <p class="eval-question">${asked.length-index}. ${escapeHTML(q.question)}</p>
   <details class="answer-box" open><summary>${q.category==="DSA"?"Candidate code and expected output":q.category==="Predict Output"?"Question, code and expected output":"Expected answer / key points"}</summary>${expectedAnswer(q)}</details>
   <div class="rating-grid">${ratings.map(r=>`<button class="rating ${q.rating===r.score?"selected":""}" data-rate="${q.id}" data-score="${r.score}"><b>${r.score}%</b>${r.name}</button>`).join("")}</div>
  </article>`).join("");
}

function scoreData(){
 const rated=asked.filter(q=>q.rating!==null);
 const by={};
 rated.forEach(q=>{(by[q.category]||(by[q.category]=[])).push(q.rating);});
 let weighted=0,totalWeight=0;
 Object.entries(by).forEach(([category,values])=>{
  const weight=weights[category]||0;
  if(weight>0){weighted+=(values.reduce((a,b)=>a+b,0)/values.length)*weight;totalWeight+=weight;}
 });
 return {rated,score:totalWeight?weighted/totalWeight:null,by};
}

function renderScores(){
 const data=scoreData();
 $("askedCount").textContent=asked.length;
 $("ratedCount").textContent=data.rated.length;
 $("overallScore").textContent=data.score===null?"—":`${Math.round(data.score)}%`;
 $("currentLevel").textContent=asked.length?[...new Set(asked.map(q=>q.difficulty))].join(" / "):"Any level";
 $("categoryScores").innerHTML=Object.keys(data.by).length?Object.entries(data.by).map(([category,values])=>{
  const average=values.reduce((a,b)=>a+b,0)/values.length;
  return `<div class="category-row"><div class="category-label"><span>${escapeHTML(category)} (${values.length})</span><strong>${Math.round(average)}%</strong></div><div class="track"><span style="width:${average}%"></span></div></div>`;
 }).join(""):"<p class=\"muted tiny\">Scores appear after you rate answers.</p>";
}

function renderAll(){buildCategoryOptions();renderBank();renderAsked();renderScores();}

$("beginBtn").addEventListener("click",()=>{$("setup").classList.add("hidden");$("workspace").classList.remove("hidden");renderAll();});
$("categoryFilter").addEventListener("change",renderBank);
$("difficultyFilter").addEventListener("change",renderBank);
$("searchInput").addEventListener("input",renderBank);
$("questionBank").addEventListener("click",event=>{const button=event.target.closest("[data-add]");if(button)addQuestion(button.dataset.add,button.dataset.difficulty,button.dataset.question);});
$("askedQuestions").addEventListener("click",event=>{
 const copy=event.target.closest("[data-copy-text]");if(copy){copyText(decodeURIComponent(copy.dataset.copyText),copy);return;}
 const rate=event.target.closest("[data-rate]");if(rate){const item=asked.find(q=>q.id===Number(rate.dataset.rate));if(item){item.rating=Number(rate.dataset.score);renderAll();}return;}
 const remove=event.target.closest("[data-remove]");if(remove){asked=asked.filter(q=>q.id!==Number(remove.dataset.remove));renderAll();}
});
$("clearQuestionsBtn").addEventListener("click",()=>{if(asked.length&&confirm("Clear all questions and ratings?")){asked=[];renderAll();}});
$("resetBtn").addEventListener("click",()=>{if(confirm("Reset this interview session?")){asked=[];nextId=1;$("workspace").classList.add("hidden");$("setup").classList.remove("hidden");}});
$("printBtn").addEventListener("click",()=>window.print());

loadInterviewData();
