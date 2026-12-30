import {gateLink,studentGuard} from './access.js';
import {el,box,link,button,field,tr,db,user,account,ok,rows,download,toast,locale} from './common.js';
import {card} from './explorer.js';
export const paths=[
 ['Clinical Engineering','Support safe equipment use across a hospital.','Physiology, circuits, clinical workflows','Equipment inventories, risk ranking, service documentation','Spreadsheets, maintenance management software','Build a maintenance dashboard from fictional device records.','Compare downtime measures across equipment classes.','Clinical engineering trainee → equipment specialist → service lead','https://www.who.int/health-topics/medical-devices'],
 ['Biomedical Instrumentation','Understand how physical measurements become digital signals.','Circuits, sampling, statistics','Sensor characterization, uncertainty, signal filtering','Python, SciPy, LTspice','Plot drift and noise in a simulated sensor signal.','Compare error across sampling rates.','Test intern → instrumentation engineer → systems engineer','https://docs.scipy.org/doc/scipy/tutorial/signal.html'],
 ['Medical Device Design','Turn user needs into testable product requirements.','Mechanics, human factors, design controls','CAD, design reviews, traceability','FreeCAD, Git','Model a nonclinical display stand and document its requirements.','Compare task completion across interface layouts.','Design intern → product engineer → design lead','https://www.fda.gov/medical-devices'],
 ['Biomedical Artificial Intelligence','Evaluate predictive models and their limits.','Probability, linear algebra, ethics','Baseline modeling, calibration, bias analysis','Python, scikit-learn','Compare simple classifiers on synthetic tabular data.','Document calibration and error by subgroup.','Data intern → machine learning engineer → evaluation lead','https://scikit-learn.org/stable/user_guide.html'],
 ['Medical Imaging','Study how image quality affects interpretation.','Physics, anatomy, Fourier methods','Visualization, segmentation metrics, quality control','3D Slicer, ImageJ','Measure a synthetic phantom using two segmentation methods.','Quantify agreement and report uncertainty.','Imaging intern → imaging analyst → imaging scientist','https://slicer.readthedocs.io/'],
 ['Bioinformatics','Organize public biomedical knowledge and data provenance.','Statistics, programming, data ethics','Metadata validation, visualization, reproducible reporting','R, Quarto, SQL','Build a searchable catalog of research paper metadata.','Measure missing metadata by publication year.','Data curator → bioinformatics analyst → research data lead','https://www.ebi.ac.uk/training/'],
 ['Biomechanics','Relate movement to mechanical loads.','Statics, dynamics, anatomy','Coordinate systems, kinematics, uncertainty','OpenSim, Python','Plot joint angles from a public example motion file.','Compare two motion summaries and describe assumptions.','Movement lab intern → biomechanics analyst → research engineer','https://opensim.stanford.edu/'],
 ['Rehabilitation Engineering','Design accessible tools with user participation.','Ergonomics, motor control, accessibility','Participatory design, usability evaluation','Figma, FreeCAD','Prototype a keyboard-only interface for a learning activity.','Assess accessibility using a published rubric.','Assistive technology intern → accessibility engineer → design lead','https://www.w3.org/WAI/'],
 ['Tissue Engineering','Study the evidence and ethics behind regenerative medicine.','Cell biology, materials science, ethics','Critical reading, evidence grading, literature synthesis','Zotero, spreadsheets','Create an evidence map of published review articles.','Compare reporting of limitations across reviews.','Literature review intern → research assistant → translational scientist','https://pubmed.ncbi.nlm.nih.gov/'],
 ['Regulatory Affairs','Understand how regulators evaluate medical products.','Device classification, ethics, quality systems','Document control, gap analysis, regulatory writing','Spreadsheets, version control','Build a traceability matrix for a fictional product brief.','Compare public guidance across jurisdictions.','Regulatory intern → specialist → regulatory lead','https://www.fda.gov/medical-devices'],
 ['Biomedical Research','Evaluate evidence and communicate uncertainty.','Study design, statistics, research ethics','Literature search, reproducibility, scientific writing','Zotero, R, Quarto','Write an annotated bibliography and a reproducible descriptive report.','Draft a research question, limitations and analysis plan.','Research intern → research assistant → investigator','https://pubmed.ncbi.nlm.nih.gov/'],
 ['Healthcare Technology Entrepreneurship','Assess the need for a health technology product.','Health economics, ethics, procurement','Stakeholder mapping, market analysis, budgeting','Spreadsheets, presentation software','Build a cost model for a fictional scheduling service.','Compare assumptions against published procurement data.','Product intern → product manager → venture lead','https://www.nibib.nih.gov/']
];
export const templates={
 'Biomedical CV':['Name · email · portfolio','Target role and relevant strengths','Education and relevant coursework','Engineering project — need, role, tools, measurable result','Experience — contribution, evidence, dates','Technical skills and certifications'],
 'Research CV':['Name · contact · researcher identifier','Research interests','Education and supervision','Research experience — question, role, outcome','Publications — full citation and status','Presentations, awards, software and teaching'],
 'Cover letter':['Date · recipient · role','Dear [name],','Why this team and role?','Describe one relevant achievement with evidence.','Relate it to a stated requirement.','Availability and closing','Sincerely, [name]'],
 'Statement of purpose':['Program and word limit','Motivation grounded in a specific experience','Academic preparation and skills','Project evidence and lessons','Faculty or program fit','Career goals and intended contribution'],
 'Research interest statement':['Topic and question','Evidence gap and key references','Aim and rationale','Proposed analysis and ethical considerations','Feasibility, mentorship and limitations','Expected contribution'],
 'Internship checklist':['[ ] Verify eligibility and location','[ ] Record deadline and time zone','[ ] Tailor CV and letter','[ ] Confirm references and transcripts','[ ] Submit through official channel','[ ] Save confirmation and follow-up date'],
 'Portfolio checklist':['[ ] Explain the user need','[ ] Identify individual contribution','[ ] Include reproducible examples','[ ] Report validation and limitations','[ ] Remove confidential data','[ ] Test links and accessibility'],
 'Interview preparation':['Role and organization','Three requirements and matching evidence','Situation · task · action · result','Explain a technical trade-off','Describe an ethical challenge','Questions for the team','Follow-up notes']
};
export async function checklist(parent,track,steps){
 const p=box(parent,'Checklist');
 const remote=studentGuard();
 const completed=new Set(remote?(await ok(db.from('progress').select('step').eq('track',track))).map(x=>x.step):[]);
 const key='bio-roadmap:'+track;
 if(!remote){
  el(p,'p','Progress stays in this browser on this device. It does not sync to your account.','muted').lang='en';
  gateLink(p,'Save roadmap progress to cloud');
  try{for(const step of JSON.parse(localStorage.getItem(key)||'[]'))if(steps.includes(step))completed.add(step)}catch{toast('An error occurred')}
 }
 const meter=el(p,'progress');meter.max=steps.length;meter.value=completed.size;meter.setAttribute('aria-label',tr('Progress'));
 for(const step of steps){
  const c=field(p,step,'checkbox',completed.has(step));
  c.onchange=async()=>{
   c.disabled=true;
   try{
    if(!remote){
     const next=new Set(completed);
     c.checked?next.add(step):next.delete(step);
     localStorage.setItem(key,JSON.stringify([...next]));
    }else{
    const data={track,step,account:user.id};
    await ok(c.checked?db.from('progress').insert(data):db.from('progress').delete().match(data));
    }
    c.checked?completed.add(step):completed.delete(step);meter.value=completed.size;
   }catch{c.checked=!c.checked;toast('An error occurred')}finally{c.disabled=false}
  };
 }
}
export async function career(parent,key,data){
 const path=paths.find(row=>row[0]===key);
 if(!path){
  const grid=el(parent,'div','','grid');
  for(const [name,overview] of paths){
   const c=box(grid,'','card bio-item');
   link(el(c,'h2'),name,'#bio/paths/'+encodeURIComponent(name));
   el(c,'p',overview).lang='en';
  }
  return link(parent,'Application toolkit','#bio/toolkit','cta');
 }
 link(parent,'Career roadmaps','#bio/paths');
 el(parent,'h2',tr(key));
 const [name,overview,subjects,skills,tools,project,research,career,url]=path;
 const grid=el(parent,'div','','timeline');
 const info={'Overview':overview,'Foundations':subjects,'Skills':skills,'Tools':tools,'Project':project,
 'Portfolio':'Publish a short case study with your role, a diagram, evidence and limitations. Include a link to your work with '+tools+'.',
 'Internship preparation':'Compare three postings in '+name+'. Map each required skill to a project example and prepare a one-minute walkthrough.',
 'Research preparation':research,'Career progression':career};
 for(const [label,value] of Object.entries(info)){const part=el(grid,'section');const d=el(part,'details');d.open=label==='Overview';el(d,'summary',tr(label));const t=el(d,'p',value);t.lang='en';t.dir='ltr'}
 link(box(grid,'Learning resources'),'Visit source ↗',url);
 await checklist(parent,key,Object.keys(info));
 const matches=data.filter(p=>p.specialty===key);
 if(matches.length)for(const item of matches)card(parent,item);
}
export function toolkit(parent,initial){
 const catalog=el(parent,'div','','resource-index');
 const p=box(parent,'Application toolkit');
 const choose=field(p,'File',Object.keys(templates));
 if(Object.hasOwn(templates,initial))choose.value=initial;
 const editor=field(p,'Edit','textarea');
 editor.rows=16;editor.dir='auto';editor.className='editor';
 const drafts={};
 function show(){editor.value=drafts[choose.value]??templates[choose.value].join('\n\n')}
 editor.oninput=()=>drafts[choose.value]=editor.value;
 for(const title of Object.keys(templates)){
  const a=link(catalog,title,'#bio/toolkit/'+encodeURIComponent(title),'card');
  el(a,'small',tr(/checklist|interview/i.test(title)?'Preparation':/CV/.test(title)?'CV':'Writing'));
  a.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();choose.value=title;show();editor.focus();editor.scrollIntoView({block:'nearest'});
  };
 }
 choose.onchange=show;show();
 button(p,'Download',()=>download(choose.value+'.txt',editor.value),'primary');
}
