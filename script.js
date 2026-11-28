const STORAGE_KEY = "commentspace-demo-v1";
const bannedTerms = [
  // Demo-only illustrative terms; replace with a carefully reviewed multilingual moderation list.
  "exampleabuseword1", "exampleabuseword2"
];
const spamPatterns = [
  /(https?:\/\/\S+\s*){3,}/i,
  /(buy now|free money|click here)\b.*\1/i
];

const form = document.getElementById("commentForm");
const usernameInput = document.getElementById("username");
const textInput = document.getElementById("commentText");
const sourceLanguage = document.getElementById("sourceLanguage");
const shareLocation = document.getElementById("shareLocation");
const locationText = document.getElementById("locationText");
const targetLanguage = document.getElementById("targetLanguage");
const messageBox = document.getElementById("formMessage");
const commentsList = document.getElementById("commentsList");
const reportsList = document.getElementById("reportsList");
let state = loadState();

function loadState(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {comments:[], reports:[]}; }
  catch { return {comments:[], reports:[]}; }
}
function saveState(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function escapeHTML(value){
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function languageName(code){
  const option = [...sourceLanguage.options, ...targetLanguage.options].find(o => o.value===code);
  return option ? option.textContent : code;
}
function hasExcessSymbols(text){
  const compact = text.replace(/\s/g,"");
  if (!compact) return true;
  const symbolOnly = /^[^a-zA-Z0-9\u0C00-\u0C7F\u0900-\u097F\u0B80-\u0BFF\u0C80-\u0CFF\u0D00-\u0D7F]+$/u.test(compact);
  const repeated = /(.)\1{7,}/u.test(compact);
  const symbolRatio = (compact.match(/[^\p{L}\p{N}]/gu)||[]).length / compact.length;
  return symbolOnly || repeated || (compact.length >= 12 && symbolRatio > .75);
}
function validateComment(text){
  const normalized = text.toLowerCase();
  if (bannedTerms.some(term => normalized.includes(term))) return "This comment contains a blocked term. Please edit it and try again.";
  if (hasExcessSymbols(text)) return "Please enter a meaningful comment, not repeated or symbol-only characters.";
  if (spamPatterns.some(pattern => pattern.test(text))) return "This comment looks like spam. Please revise it.";
  if (/(\b[\p{L}\p{N}]+\b)(?:\s+\1){4,}/iu.test(text)) return "Repeated text detected. Please avoid spam-like repetition.";
  return "";
}
function setMessage(text, success=false){
  messageBox.textContent=text;
  messageBox.className="message"+(success?" success":"");
}
document.getElementById("charCount").textContent="0/500";
textInput.addEventListener("input",()=>document.getElementById("charCount").textContent=`${textInput.value.length}/500`);
shareLocation.addEventListener("change",()=>{
  locationText.hidden=!shareLocation.checked;
  if(!shareLocation.checked) locationText.value="";
});
form.addEventListener("submit",e=>{
  e.preventDefault();
  const username=usernameInput.value.trim();
  const text=textInput.value.trim();
  if(!username || !text){setMessage("Please enter a username and comment.");return;}
  const issue=validateComment(text);
  if(issue){setMessage(issue);return;}
  state.comments.unshift({
    id:crypto.randomUUID(), username, text, language:sourceLanguage.value,
    createdAt:new Date().toISOString(), location:shareLocation.checked?locationText.value.trim():"",
    likes:0, dislikes:0, userVote:null, translation:null
  });
  saveState(); render();
  textInput.value=""; locationText.value=""; shareLocation.checked=false; locationText.hidden=true;
  document.getElementById("charCount").textContent="0/500";
  setMessage("Your comment was posted!",true);
});
function formatTime(dateStr){
  const date=new Date(dateStr);
  return date.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
}
function render(){
  document.getElementById("commentCount").textContent=`${state.comments.length} comment${state.comments.length===1?"":"s"}`;
  document.getElementById("emptyState").hidden=state.comments.length>0;
  commentsList.innerHTML=state.comments.map(c=>`
    <article class="comment-card" data-id="${c.id}">
      <div class="comment-header">
        <div class="user-info"><div class="avatar">${escapeHTML(c.username.slice(0,1))}</div>
          <div><div class="username">${escapeHTML(c.username)}</div><div class="meta">${formatTime(c.createdAt)} · ${escapeHTML(languageName(c.language))}</div></div>
        </div>
        ${c.location?`<span class="location-tag">📍 ${escapeHTML(c.location)}</span>`:""}
      </div>
      <div class="comment-content">${escapeHTML(c.text)}</div>
      ${c.translation?`<div class="translated"><strong>Translation (${escapeHTML(languageName(c.translation.language))}):</strong><br>${escapeHTML(c.translation.text)}</div>`:""}
      <div class="comment-actions">
        <button class="action-btn ${c.userVote==="like"?"active":""}" data-action="like" data-id="${c.id}">👍 Like ${c.likes}</button>
        <button class="action-btn ${c.userVote==="dislike"?"active":""}" data-action="dislike" data-id="${c.id}">👎 Dislike ${c.dislikes}</button>
        <button class="action-btn" data-action="translate" data-id="${c.id}">🌐 Translate</button>
        <button class="action-btn report" data-action="report" data-id="${c.id}">⚑ Report</button>
      </div>
    </article>`).join("");
  renderReports();
}
commentsList.addEventListener("click",async e=>{
  const btn=e.target.closest("button[data-action]");
  if(!btn)return;
  const comment=state.comments.find(c=>c.id===btn.dataset.id);
  if(!comment)return;
  const action=btn.dataset.action;
  if(action==="like"||action==="dislike"){
    const vote=action;
    if(comment.userVote===vote){
      comment[vote==="like"?"likes":"dislikes"]=Math.max(0,comment[vote==="like"?"likes":"dislikes"]-1);
      comment.userVote=null;
    }else{
      if(comment.userVote)comment[comment.userVote==="like"?"likes":"dislikes"]=Math.max(0,comment[comment.userVote==="like"?"likes":"dislikes"]-1);
      comment[vote==="like"?"likes":"dislikes"]++;
      comment.userVote=vote;
    }
    saveState();render();
  }
  if(action==="report"){
    const reason=prompt("Why are you reporting this comment? (spam, abuse, harassment, other)");
    if(reason===null)return;
    state.reports.push({id:crypto.randomUUID(),commentId:comment.id,reason:reason.trim()||"Unspecified",status:"pending",createdAt:new Date().toISOString()});
    saveState();render();
    alert("Thank you. This comment has been flagged for review, not automatically removed.");
  }
  if(action==="translate"){
    const target=targetLanguage.value;
    if(target===comment.language){alert("This comment is already in the selected language.");return;}
    btn.disabled=true;btn.textContent="Translating…";
    try{
      const translated=await translateText(comment.text,comment.language,target);
      comment.translation={language:target,text:translated};
      saveState();render();
    }catch(err){
      alert("Translation unavailable. Configure a translation service endpoint or try again. Details: "+err.message);
      render();
    }
  }
});
async function translateText(text,source,target){
  // Demo integration: set a trusted LibreTranslate endpoint below or in your own backend.
  const endpoint = ""; // Example: https://your-libretranslate-host/translate
  if(!endpoint) throw new Error("No translation endpoint configured");
  const response=await fetch(endpoint,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({q:text,source,target,format:"text"})
  });
  if(!response.ok)throw new Error("Translation service returned "+response.status);
  const data=await response.json();
  if(!data.translatedText)throw new Error("No translated text returned");
  return data.translatedText;
}
function renderReports(){
  const pending=state.reports.filter(r=>r.status==="pending");
  document.getElementById("reportCount").textContent=`${pending.length} flagged`;
  document.getElementById("noReports").hidden=pending.length>0;
  reportsList.innerHTML=pending.map(r=>{
    const c=state.comments.find(x=>x.id===r.commentId);
    if(!c)return "";
    return `<div class="report-item"><strong>Reported comment by ${escapeHTML(c.username)}</strong>
      <p>${escapeHTML(c.text)}</p><p class="muted">Report reason: ${escapeHTML(r.reason)} · ${formatTime(r.createdAt)}</p>
      <div class="report-actions"><button class="review-btn" data-review="keep" data-report="${r.id}">Mark reviewed / keep</button>
      <button class="remove-btn" data-review="remove" data-report="${r.id}">Remove comment</button></div></div>`;
  }).join("");
}
reportsList.addEventListener("click",e=>{
  const btn=e.target.closest("button[data-review]");
  if(!btn)return;
  const report=state.reports.find(r=>r.id===btn.dataset.report);
  if(!report)return;
  if(btn.dataset.review==="remove"){
    state.comments=state.comments.filter(c=>c.id!==report.commentId);
  }
  report.status=btn.dataset.review==="remove"?"removed":"reviewed";
  saveState();render();
});
render();
