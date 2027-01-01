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
  if (!source || node.parentElement.closest('script,noscript,.brand,.opening,.legal-copy,.legal-links') ||
      ['REVQORA BIO','revqorabio@gmail.com'].includes(source)) continue;
  const original = node.data;
  const issueLink = source.match(/^Read Edition (#\d+) on Substack ↗$/);
  bindings.push(() => {
    if (issueLink && lang !== 'en') {
      const label = t('Edition')+' '+issueLink[1]+' · '+t('Read on Substack ↗');
      node.data = original.replace(source, () => label);
      return;
    }
    const date = source.match(/^(Latest edition · )?Edition (#\d+) · (.+)$/);
    if(date)node.parentElement.closest('article').dataset.date=articleDate(date[3]).toISOString().slice(0,10);
    const value = date ? (date[1] ? t('Latest edition')+' · ' : '')+
      t('Edition')+' '+date[2]+' · '+articleDate(date[3])
      .toLocaleDateString(lang==='no'?'nb-NO':lang,{dateStyle:'long',timeZone:'UTC',calendar:'gregory'}) : t(source);
    node.data = original.replace(source, () => value);
  });
}
for (const attr of ['aria-label','placeholder']) {
  for (const el of document.querySelectorAll('['+attr+']')) {
    if (el.closest('[translate="no"]')) continue;
    const key = el.getAttribute(attr);
    bindings.push(() => el.setAttribute(attr,t(key)));
  }
}
// Keep the static English DOM as fallback, including the original link targets.
const legalPage = document.head.dataset.legalPage;
const legalSource = [...document.querySelectorAll('[data-legal]')].map(node=>{
  const key=node.dataset.legal;
  const original=node.cloneNode(true);
  const references=new Map();
  for (const a of original.querySelectorAll('[data-ref]')) {
    references.set(a.dataset.ref,a);
    a.replaceWith('{'+a.dataset.ref+'}');
  }
  return {node,key,references,source:original.getAttribute('aria-label') || original.textContent};
});
const legalTokens = text => (text.match(/REVQORA BIO|REVQORA|Daily Bio Brief|MedTech|GitHub Pages|GitHub|HTTPS|Substack|Linktree|Supabase|\bIP\b|\{\w+\}/g)||[]).sort().join('|');
function legalInterface(code,labels) {
  function lookup(key,english) {
    if (code==='en') return english;
    const text=labels?.[key];
    if (typeof text==='string' && text.trim() && !/[<>\d⁇�]/.test(text) &&
        legalTokens(text)===legalTokens(english)) return text;
    missing.add('legal.'+key);
    return english;
  }
  for (const {node,key,references,source} of legalSource) {
    const text=lookup(key,source);
    const fallback=missing.has('legal.'+key);
    node.lang=fallback?'en':code;
    node.dir=fallback?'ltr':document.documentElement.dir;
    if (node.hasAttribute('aria-label')) {
      node.setAttribute('aria-label',text);
      continue;
    }
    const parts=text.split(/(\{\w+\})/g).map(part=>{
      const ref=part.slice(1,-1);
      if (!part.startsWith('{') || !references.has(ref)) return part;
      const a=references.get(ref).cloneNode(true);
      if (ref!=='email' && !fallback) {
        a.textContent=lookup(ref,a.textContent);
        if (missing.has('legal.'+ref)) {a.lang='en';a.dir='ltr'}
      }
      return a;
    });
    node.replaceChildren(...parts);
  }
  return legalPage ? [lookup(legalPage,titleKey),lookup(legalPage+'.description',description)]
                   : [t(titleKey),t(description)];
}
const titleKey = document.title.split(' |')[0];
const titleSuffix = document.title.slice(titleKey.length);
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
  $('theme').removeAttribute('aria-label');
  document.body.classList.toggle('light',light);
  $('theme').textContent=t(light?'Dark mode':'Light mode');
}
$('theme').onclick=()=>{
  theme(!document.body.classList.contains('light'));
  store('revqora-theme',document.body.classList.contains('light')?'light':'dark');
};
theme(load('revqora-theme','dark')==='light');
const aliases = {nb:'no',tl:'fil',iw:'he',in:'id'};
const normalize = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let options=[];
function indexLanguages() {
  const names=new Intl.DisplayNames(['en'],{type:'language'});
  const collator=new Intl.Collator('en',{sensitivity:'base'});
  options=Object.entries(languages).map(([code,name])=>{
    const english=names.of(code==='no'?'nb':code);
    const variants=Object.keys(aliases).filter(key=>aliases[key]===code);
    return {code,name,english,terms:normalize([name,code,english,...variants].join(' '))};
  }).sort((a,b)=>collator.compare(a.english,b.english));
}
function menu() {
  const query=normalize(search.value.trim());
  choices.replaceChildren();
  for (const {code,name,terms} of options) {
    if (!terms.includes(query)) continue;
    const button=element('button',(code===lang?'✓ ':'')+name,choices,{lang:code,dir:'auto'});
    button.setAttribute('aria-pressed',String(code===lang));
    button.onclick=()=>select(code,true);
  }
  choices.scrollTop=0;
}
trigger.onclick=()=>{
  search.value='';
  menu();
  dialog.showModal();
  dialog.scrollTop=0;
  search.focus();
  choices.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
};
dialog.onkeydown=event=>{
  if (event.key==='Escape') { event.preventDefault(); dialog.close(); return; }
  if (event.key!=='ArrowDown' && event.key!=='ArrowUp') return;
  const buttons=Array.from(choices.children);
  const idx=buttons.indexOf(event.target);
  if (event.target!==search && idx<0) return;
  event.preventDefault();
  const next=idx+(event.key==='ArrowDown'?1:-1);
  (buttons[next]||search).focus();
};
search.oninput=menu;
closeButton.onclick=()=>dialog.close();
reset.onclick=()=>select('en',true);
async function select(code,remember=false) {
  const version=++revision;
  dialog.close();
  let data={},legal={};
  try {
    if (code!=='en') [data,legal]=await Promise.all([
      json('i18n/'+code),json('i18n/legal/'+code).catch(()=>({}))
    ]);
  }
  catch {
    if (version!==revision) return;
    if (!document.body.dataset.locale) await select('en');
    if (revision===version || revision===version+1) {
      notice.textContent=t('Translation unavailable. Please retry.');
    }
    return;
  }
  if (version!==revision) return;
  dictionary=data;
  lang=code;
  missing.clear();
  if (remember) store('revqora-bio-language',lang);
  document.documentElement.lang=lang;
  document.documentElement.dir=['ar','ur','fa','he'].includes(lang)?'rtl':'ltr';
  bindings.forEach(apply=>apply());
  const [pageTitle,pageDescription]=legalInterface(lang,legal);
  document.title=pageTitle+titleSuffix;
  document.querySelector('[property="og:title"]').content=document.title;
  for (const el of document.querySelectorAll('[name=description],[property="og:description"]')) el.content=pageDescription;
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
  window.bioLanguages=languages; window.bioDictionary=dictionary;
  window.dispatchEvent(new Event("bio:refresh"));
  trigger.disabled=false;
}
async function start() {
  languages=await json('i18n/languages');
  indexLanguages();
  const browser=navigator.language;
  const detected=browser.startsWith('zh')?(/Hant|TW|HK|MO/.test(browser)?'zh-TW':'zh-CN'):browser.split('-')[0];
  const code=load('revqora-bio-language',Object.hasOwn(aliases,detected)?aliases[detected]:detected);
  const initial=Object.hasOwn(languages,code)?code:'en';
  if ($('q')) {
    entries=await json('entries');
    for(const id of ['q','category','region','audience']) $(id).oninput=render;
  }
  if ($('socials')) for(const [name,url] of await json('socials')) external($('socials'),name+' ↗',url).className='pill';
  await select(initial);
}
start().catch(async()=>{
  const saved=load('revqora-bio-language',navigator.language.split('-')[0]);
  await select(Object.hasOwn(languages,saved)?saved:'en');
  notice.textContent=t('Could not load site data. Please reload.');
});
