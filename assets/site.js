"use strict";
const $ = id => document.getElementById(id);
function element(tag, text, parent, props = {}) {
  const el = Object.assign(document.createElement(tag), {textContent:text}, props);
  parent.append(el);
  return el;
}
function load(key, fallback) {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}
async function json(path) {
  const response = await fetch('assets/'+path+'.json', {cache:'no-cache'});
  if (!response.ok) throw Error(path);
  return response.json();
}
function articleDate(source) {
  const [day,month,year]=source.split(' ');
  const months='January February March April May June July August September October November December'.split(' ');
  return new Date(Date.UTC(Number(year),months.indexOf(month),Number(day)));
}
const bindings = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode, source = node.data.trim();
  if (!source || node.parentElement.closest('script,noscript,.brand') ||
      ['REVQORA BIO','revqorabio@gmail.com'].includes(source)) continue;
  const original = node.data;
  bindings.push(() => {
    const date = source.match(/^(Latest edition · )?Edition (#\d+) · (.+)$/);
    const value = date ? (date[1] ? t('Latest edition')+' · ' : '')+
      t('Edition')+' '+date[2]+' · '+articleDate(date[3])
      .toLocaleDateString(lang,{dateStyle:'long',timeZone:'UTC'}) : t(source);
    node.data = original.replace(source, () => value);
  });
}
for (const attr of ['aria-label','placeholder']) {
  for (const el of document.querySelectorAll('['+attr+']')) {
    const key = el.getAttribute(attr);
    bindings.push(() => el.setAttribute(attr,t(key)));
  }
}
const titleKey = document.title.split(' |')[0];
const description = document.querySelector('[name=description]').content;
const trigger = element('button','',document.querySelector('nav'),{id:'locale'});
trigger.disabled=true;
trigger.setAttribute('aria-haspopup','dialog');
const globe = document.createElementNS('http://www.w3.org/2000/svg','svg');
globe.setAttribute('width',22);
globe.setAttribute('height',22);
globe.setAttribute('aria-hidden',true);
const path = document.createElementNS(globe.namespaceURI,'path');
path.setAttribute('d','M2 11a9 9 0 1 0 18 0a9 9 0 1 0-18 0M2 11h18M11 2C6 6 6 16 11 20C16 16 16 6 11 2Z');
path.setAttribute('stroke','currentColor');
path.setAttribute('stroke-width',1.6);
path.setAttribute('fill','none');
globe.append(path);
trigger.append(globe);
const label = element('span','English',trigger);
const notice = element('p','',trigger.closest('.wrap'),{id:'notice',role:'status'});
const dialog = element('dialog','',document.body);
dialog.setAttribute('aria-labelledby','language');
const heading = element('h2','',dialog,{id:'language'});
const closeButton = element('button','',dialog);
const reset = element('button','English',dialog,{lang:'en'});
const search = element('input','',dialog,{type:'search',autofocus:true});
const choices = element('div','',dialog,{id:'choices'});
let languages = {en:'English'}, lang='en', dictionary={}, entries=[], revision=0;
const missing = new Set();
function t(key) {
  if (lang==='en') return key;
  if (Object.hasOwn(dictionary,key) && typeof dictionary[key]==='string' && dictionary[key].trim()) return dictionary[key];
  missing.add(key);
  return key;
}
function external(parent,name,href) {
  if (new URL(href).protocol==='https:') return element('a',name,parent,{href,target:'_blank',rel:'noopener noreferrer'});
}
function render() {
  if (!$('q')) return;
  const q=$('q').value.trim().toLowerCase();
  $('results').replaceChildren();
  for (const row of entries) {
    const [name,category,region,audience,desc,url]=row;
    if (['category','region','audience'].some((id,i)=>$(id).value &&
        (i===2 ? !audience.split(' ').includes($(id).value) : row[i+1]!==$(id).value))) continue;
    if (![...row,t(category),t(region),t(desc),...audience.split(' ').map(t)].join(' ').toLowerCase().includes(q)) continue;
    const card=element('article','',$('results'),{className:'card'});
    element('span',t(category)+' · '+t(region),card,{className:'tag'});
    element('h2',name,card,{dir:'ltr'});
    element('p',t(desc),card);
    external(card,t('Visit source ↗'),url);
  }
  const count=$('results').childElementCount;
  $('count').textContent=count.toLocaleString(lang)+' '+t('resources');
  if (!count) element('p',t('No matching resources. Try changing the filters.'),$('results'));
}
function theme(light) {
  document.body.classList.toggle('light',light);
  $('theme').textContent=t(light?'Dark mode':'Light mode');
}
$('theme').onclick=()=>{
  theme(!document.body.classList.contains('light'));
  store('revqora-theme',document.body.classList.contains('light')?'light':'dark');
};
theme(load('revqora-theme','dark')==='light');
function menu() {
  choices.replaceChildren();
  const names=new Intl.DisplayNames(['en'],{type:'language'});
  for (const [code,name] of Object.entries(languages)) {
    if (!(name+' '+code+' '+names.of(code)).toLowerCase().includes(search.value.trim().toLowerCase())) continue;
    const button=element('button',(code===lang?'✓ ':'')+name,choices,{lang:code,dir:'auto'});
    button.setAttribute('aria-pressed',String(code===lang));
    button.onclick=()=>select(code,true);
  }
}
trigger.onclick=()=>{search.value='';menu();dialog.showModal();search.focus()};
search.oninput=menu;
closeButton.onclick=()=>dialog.close();
reset.onclick=()=>select('en',true);
async function select(code,remember=false) {
  const version=++revision;
  dialog.close();
  let data={};
  try { if(code!=='en') data=await json('i18n/'+code); }
  catch {
    if (version!==revision) return;
    if (!document.body.dataset.locale) await select('en');
    if (revision===version || revision===version+1) {
      notice.textContent='Translation unavailable. Please retry.';
    }
    return;
  }
  if (version!==revision) return;
  dictionary=data;
  lang=code;
  missing.clear();
  if (remember) store('revqora-bio-language',lang);
  document.documentElement.lang=lang;
  document.documentElement.dir=['ar','ur'].includes(lang)?'rtl':'ltr';
  bindings.forEach(apply=>apply());
  document.title=t(titleKey)+' | REVQORA BIO';
  document.querySelector('[property="og:title"]').content=document.title;
  for (const el of document.querySelectorAll('[name=description],[property="og:description"]')) el.content=t(description);
  label.textContent=languages[lang];
  heading.textContent=t('Language');
  trigger.setAttribute('aria-label',heading.textContent+' · '+label.textContent);
  closeButton.textContent=t('Close');
  search.placeholder=t('Search languages');
  search.setAttribute('aria-label',search.placeholder);
  theme(document.body.classList.contains('light'));
  render();
  notice.textContent=lang==='en'?'':t('Machine translation. External articles remain in their original language.');
  if (missing.size) {
    notice.textContent+=' '+t('Some text is shown in English.');
    console.warn('Missing translations',lang,...missing);
  }
  document.body.dataset.locale=lang;
  trigger.disabled=false;
}
async function start() {
  languages=await json('i18n/languages');
  const browser=navigator.language;
  const detected=browser.startsWith('zh')?(/Hant|TW|HK|MO/.test(browser)?'zh-TW':'zh-CN'):browser.split('-')[0];
  const code=load('revqora-bio-language',detected);
  if ($('q')) {
    entries=await json('entries');
    for(const id of ['q','category','region','audience']) $(id).oninput=render;
  }
  if ($('socials')) for(const [name,url] of await json('socials')) external($('socials'),name+' ↗',url).className='pill';
  await select(Object.hasOwn(languages,code)?code:'en');
}
start().catch(()=>{notice.textContent='Could not load site data. Please reload.'});
