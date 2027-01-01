import {el,tr,link,field} from './common.js';
export const terms=[
 [
  "Biomedical Engineering",
  "Engineering applied to biology and health.",
  "It connects biological requirements to measurable design specifications.",
  "Biomedical Research",
  1
 ],
 [
  "Clinical Engineering",
  "Engineering for technology used in hospitals.",
  "Teams evaluate equipment performance and manage maintenance throughout its life cycle.",
  "Clinical Engineering",
  3
 ],
 [
  "Biomedical Instrumentation",
  "Tools for measuring biological signals.",
  "Sensors and circuits convert physical quantities into readable signals.",
  "Biomedical Instrumentation",
  6
 ],
 [
  "Medical Devices",
  "Products intended for a medical purpose.",
  "Intended use and risk influence regulatory requirements.",
  "Medical Device Design",
  12
 ],
 [
  "Biosensors",
  "Sensors that detect a biological or chemical target.",
  "A recognition element is coupled to a signal transducer.",
  "Biomedical Instrumentation",
  2
 ],
 [
  "Medical Imaging",
  "Methods for viewing structures inside the body.",
  "Reconstruction converts measured signals into spatial information.",
  "Medical Imaging",
  6
 ],
 [
  "Biomedical Signal Processing",
  "Extracting information from biological signals.",
  "Filtering and spectral analysis help distinguish patterns from noise.",
  "Biomedical Instrumentation",
  2
 ],
 [
  "Biomedical Artificial Intelligence",
  "Computational models applied to biomedical data.",
  "Independent evaluation measures how well a model generalizes.",
  "Biomedical Artificial Intelligence",
  5
 ],
 [
  "Bioinformatics",
  "Computing for biological information.",
  "Algorithms organize and compare molecular data.",
  "Bioinformatics",
  7
 ],
 [
  "Biomechanics",
  "The study of forces and movement in living systems.",
  "Mechanical models relate loads to motion and deformation.",
  "Biomechanics",
  11
 ],
 [
  "Tissue Engineering",
  "Research on restoring tissue function.",
  "The field studies interactions between cells and supporting materials.",
  "Tissue Engineering",
  0
 ],
 [
  "Rehabilitation Engineering",
  "Technology that supports daily activities and independence.",
  "Designers evaluate assistive systems against individual functional goals.",
  "Rehabilitation Engineering",
  9
 ],
 [
  "Regulatory Affairs",
  "Work on rules for developing and marketing products.",
  "Specialists match product claims to required evidence and documentation.",
  "Regulatory Affairs",
  3
 ],
 [
  "Clinical Trials",
  "Research studies involving participants and interventions.",
  "A protocol defines outcomes and how the study evaluates them.",
  "Biomedical Research",
  12
 ],
 [
  "Research Internship",
  "A temporary placement on a research team.",
  "Check supervision, learning goals and expected project outputs.",
  "Biomedical Research",
  15
 ],
 [
  "Fellowship",
  "Support for a period of training or research.",
  "The award conditions define costs covered and reporting duties.",
  "Biomedical Research",
  16
 ],
 [
  "Scholarship",
  "Financial support for study.",
  "Selection criteria and renewal rules vary by sponsor.",
  "Biomedical Research",
  17
 ],
 [
  "Eligibility Criteria",
  "Requirements for consideration.",
  "Meeting the minimum conditions does not guarantee selection.",
  "Biomedical Research",
  14
 ]
];
export function glossary(parent,data,id){
 const input=field(parent,'Search','search');
 const grid=el(parent,'div','','grid');
 function update(){
  grid.replaceChildren();
  for(const [i,[term,plain,technical,path,related]] of terms.entries()){
   if(![term,plain,technical,path].flatMap(t=>[t,tr(t)]).join(' ').toLowerCase().includes(input.value.trim().toLowerCase()))continue;
   const card=el(grid,'article','','card bio-item');
   const title=el(card,'h2',tr(term));
   title.id='term-'+i;title.tabIndex=-1;
   if(term!==tr(term))el(card,'bdi',term,'muted').lang='en';
   el(card,'p',tr(plain));
   el(card,'p',tr(technical),'muted');
   el(card,'strong',tr('Related terms'));
   link(card,terms[related][0],'#bio/glossary/'+related);
   link(card,path,'#bio/paths/'+encodeURIComponent(path),'pill');
   for(const p of data.filter(p=>p.specialty===path&&(path!=='Biomedical Research'||i===0||i===14&&p.category==='Internship'||i===17))){
    link(card,p.title,'#bio/item/'+p.id,'bio-link');
   }
   if(i<14)link(card,'Research discovery','https://pubmed.ncbi.nlm.nih.gov/?term='+encodeURIComponent(term),'bio-link');
  }
  if(!grid.children.length)el(grid,'p',tr('No results')).role='status';
 }
 input.oninput=update;update();
}
