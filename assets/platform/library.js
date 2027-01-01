import {el,link,box,field,tr,button,locale} from './common.js';
import {picture} from './scene.js';
const nibib='https://www.nibib.nih.gov/science-education/science-topics/';
export const lessons=[
 ['Biosensors','A sensor converts a physical or chemical change into a measurable signal. A continuous glucose monitor samples interstitial fluid. Its readings can lag blood glucose when levels change rapidly. Compare response time, drift and calibration before comparing accuracy.','NIDDK','https://www.niddk.nih.gov/health-information/diabetes/overview/managing-diabetes/continuous-glucose-monitoring'],
 ['Medical imaging','CT measures X-ray attenuation from multiple angles. MRI uses magnetic fields and radiofrequency pulses to measure signals from tissue. When comparing images, separate spatial resolution from contrast and acquisition time.','NIBIB',nibib+'magnetic-resonance-imaging-mri'],
 ['Biomedical instrumentation','An ECG measures voltage differences between electrodes. Movement can distort the baseline. A filter can also alter the waveform. Compare a public recording before and after filtering and document which features changed.','PhysioNet','https://physionet.org/content/mitdb/1.0.0/'],
 ['Medical devices','Start with the intended user, setting and use. For a portable monitor, consider what happens when a low battery warning goes unnoticed. Trace that risk to a design requirement and a test with a measurable outcome.','FDA','https://www.fda.gov/medical-devices/device-advice-comprehensive-regulatory-assistance/human-factors-and-medical-devices'],
 ['Clinical engineering','Maintenance priorities depend on the consequences of failure, equipment condition and service guidance. A useful equipment register links each asset to its location, service history and next inspection.','WHO','https://www.who.int/health-topics/medical-devices'],
 ['Healthcare AI','If scans from the same patient appear in training and evaluation sets, the model can appear more accurate than it is. Split by patient and evaluate performance at other sites. Examine false negatives by subgroup.','FDA','https://www.fda.gov/medical-devices/software-medical-device-samd/artificial-intelligence-enabled-medical-devices'],
 ['Research methods','State a question, population, comparison and outcome before searching. Record search terms and dates. Compare study designs, missing observations and confidence intervals before interpreting a reported effect.','Cochrane','https://training.cochrane.org/handbook/current'],
 ['Biomedical career preparation','Choose one job description and map each skill to evidence. For a prototype, show the user need, one design trade-off, test results and a limitation. Remove confidential information before sharing a portfolio.','MIT','https://capd.mit.edu/resources/resumes/']
];
export function library(parent,collab,id){
 const body=el(parent,'div','','learning');body.lang='en';body.dir='ltr';
 if(collab){
  el(body,'p','Born in India. Built with a Global Vision.');
  for(const [name,desc] of [
   ['Universities and research groups','Share a lab opening, funded programme or call for student projects. Include the official institution page, eligibility and application deadline.'],
   ['Hospitals, companies and startups','Suggest a clinical engineering placement or MedTech design challenge. Specify the location, supervision, funding and application process.'],
   ['Event organizers','Send the official conference or workshop page with dates, accessibility information, fees and registration terms.']
  ])el(box(body,name),'p',desc);
  el(body,'p','Send a public source and contact details for verification. Do not send patient records or confidential materials. Editorial review does not guarantee publication.');
  const a=el(body,'a','revqorabio@gmail.com','cta');a.href='mailto:revqorabio@gmail.com';return;
 }
 el(body,'p','Biomedical engineering and MedTech · Reading guides');
 const topics=el(body,'div','','guide-links');
 for(const [i,[title]] of lessons.entries()){
  const a=link(topics,title,'#bio/knowledge/'+i,'pill');
  if(String(i)===id)a.setAttribute('aria-current','page');
 }
 for(const [i,[title,text,source,url]] of lessons.entries()){
  const d=el(body,'details','','lesson');d.open=String(i)===id;
  el(d,'summary',title);el(d,'p',text);link(d,source,url);
 }
}
const editions=[...document.querySelectorAll('body main #daily-brief article')];
export function archive(){
 const grid=editions[0]?.parentElement;
 if(!grid||!location.pathname.endsWith('daily-brief.html'))return;
 document.getElementById('browse-editions')?.remove();
 const panel=el(grid.parentNode,'div','','bio-form browse');panel.id='browse-editions';grid.before(panel);
 const q=field(panel,'Search','search');
 const filter=field(panel,'Category',[[0,tr('All')],[1,tr('Research discovery')],[2,tr('Opportunities')],[3,'Sunday']]);
 const date=field(panel,'Publication date','date');
 const order=field(panel,'Edition',[['new',tr('Newest first')],['old','#001 →']]);
 const count=el(panel,'output');
 // Classify only by the published title and URL. Never infer article contents.
 const topics=[['Research discovery',/research|academic/i],['Opportunities',/opportunit|deadline|eligibil/i],['Sunday',/sunday/i]];
 const matches=new Map();
 for(const item of editions){
  item.querySelector('.edition-topics')?.remove();
  const source=item.querySelector('h2').textContent+' '+decodeURI(item.querySelector('a').pathname).replaceAll('-',' ');
  const names=topics.filter(([,re])=>re.test(source)).map(([name])=>name);
  matches.set(item,names);
  if(names.length && !item.querySelector('p')){
   const tags=el(item,'small',names.map(tr).join(' · '),'edition-topics');
   item.querySelector('a').before(tags);
  }
 }
 function update(event){
  const topic=topics[filter.selectedIndex-1]?.[0];
  let n=0;
  const sorted=order.value==='old'?[...editions].reverse():editions;
  for(const item of sorted){
   const text=item.textContent+' '+decodeURI(item.querySelector('a').pathname).replaceAll('-',' ');
   item.hidden=Boolean(date.value&&item.dataset.date!==date.value)||Boolean(topic&&!matches.get(item).includes(topic))||!text.toLowerCase().includes(q.value.toLowerCase().trim());
   if(!item.hidden)n++;
   grid.append(item);
  }
  if(event&&!window.bioMotion?.matches&&grid.animate){
   grid.animate([{opacity:.65,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'ease-out'});
  }
  count.value=tr('Results')+' · '+n;
 }
 panel.oninput=update;
 button(panel,'Clear filters',()=>{q.value=date.value='';filter.selectedIndex=order.selectedIndex=0;update()});
 update();
}
export function highlights(hero,data){
 document.querySelector('.feature-band')?.remove();
 const band=el(hero.parentNode,'section','','feature-band');hero.after(band);
 const grid=el(band,'div','','grid');
 for(const [i,[name,k,desc]] of [
  ['Opportunities','explore',data.find(p=>p.kind==='Opportunities')?.title],
  ['Research discovery','research',data.find(p=>p.kind==='Research record')?.title],
  ['Career roadmaps','paths','12 · '+tr('Career paths')]
 ].entries()){
  const a=link(grid,'','#bio/'+k,'card gateway');
  el(a,'small','0'+(i+1)+'   /   BIO');el(a,'h2',tr(name));el(a,'span',desc||tr('Explore'));
 }
 const s=el(band,'div','','crosslinks');
 link(s,'Biomedical Knowledge Center','#bio/knowledge');link(s,'Collaboration','#bio/collaboration');
}
