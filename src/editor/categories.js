// Categorias (disciplinas) da avaliação.
import {button,dialog,doc,ui} from './core.js';
import {id} from '../models.js';
import {categoryColor,esc} from '../render.js';
import {mutate,show} from './sheet.js';
import {paintStatus} from './account.js';

// ---- Categorias (disciplinas) da avaliação ----
const categoryPalette=['#1c7ed6','#f08c00','#2f9e44','#e03131','#7048e8','#0c8599','#d6336c','#8d5a2b','#5c940d','#495057'];
export const categoriesOf=d=>d.categories||[];
export const categoryById=(d,categoryId)=>categoriesOf(d).find(c=>c.id===categoryId);
let categoryAssign=null;
export function categoryRow(c,count){
 return '<div class="cat-row" data-id="'+esc(c.id)+'"><input type="color" class="cat-color" value="'+esc(categoryColor(c.color))+'" aria-label="Cor da categoria" title="Escolher cor">'+
  '<input type="text" class="cat-name" value="'+esc(c.name)+'" placeholder="Nome da disciplina" aria-label="Nome da categoria" maxlength="60">'+
  '<span class="cat-count">'+(count?count+' '+(count===1?'questão':'questões'):'')+'</span>'+
  button('cat-del','close','','class="cat-del" aria-label="Excluir categoria" title="Excluir categoria"')+'</div>';
}
export function nextCategoryColor(used){return categoryPalette.find(c=>!used.includes(c))||categoryPalette[used.length%categoryPalette.length];}
function categoriesForm({addNew=false}={}){
 const d=doc(),cats=categoriesOf(d);
 const counts=id=>d.items.filter(i=>i.kind==='question'&&i.categoryId===id).length;
 const rows=cats.map(c=>categoryRow(c,counts(c.id)));
 if(addNew||!cats.length)rows.push(categoryRow({id:'new-'+id(),name:'',color:nextCategoryColor(cats.map(c=>c.color))},0));
 return '<form id="categories-form"><p class="hint">Para provas com mais de uma disciplina. Cada questão pode ter uma categoria, que aparece como uma bolinha colorida ao lado do texto. Organizar para economizar espaço e as versões A/B não misturam questões de categorias diferentes.</p>'+
  '<div class="cat-list">'+rows.join('')+'</div>'+button('cat-add','plus','Adicionar categoria','class="cat-add"')+
  '<label class="check-field"><input type="checkbox" name="legend" '+(d.categoryLegend===false?'':'checked')+'><span>Mostrar a legenda das cores no início da prova</span></label>'+
  '<p class="warning" role="status"></p><button class="primary">Salvar categorias</button></form>';
}
export function openCategories({assignTo=null,addNew=false}={}){
 categoryAssign=assignTo;
 show('Categorias da avaliação',categoriesForm({addNew}));
 requestAnimationFrame(()=>{const names=[...dialog.querySelectorAll('.cat-name')];(names.find(n=>!n.value)||names[0])?.focus();});
}
export function saveCategories(form){
 const status=form.querySelector('[role="status"]');
 const rows=[...form.querySelectorAll('.cat-row')].map(row=>({id:row.dataset.id,name:row.querySelector('.cat-name').value.trim(),color:row.querySelector('.cat-color').value}));
 const filled=rows.filter(r=>r.name);
 const names=filled.map(r=>r.name.toLocaleLowerCase('pt-BR'));
 if(new Set(names).size!==names.length){status.textContent='Há duas categorias com o mesmo nome.';return;}
 const before=new Set(categoriesOf(doc()).map(c=>c.id));
 const cats=filled.map(r=>({...r,id:r.id.startsWith('new-')?id():r.id}));
 const created=cats.find((c,i)=>filled[i].id.startsWith('new-'));
 const keep=new Set(cats.map(c=>c.id));
 const assign=categoryAssign;categoryAssign=null;
 mutate(d=>{
  d.categories=cats;
  d.categoryLegend=form.elements.legend.checked;
  for(const q of d.items)if(q.categoryId&&!keep.has(q.categoryId))delete q.categoryId;
  if(assign&&created){const q=d.items.find(i=>i.id===assign);if(q)q.categoryId=created.id;}
 });
 dialog.close();
 ui.notice=cats.length?cats.length+' '+(cats.length===1?'categoria salva':'categorias salvas')+'.':'Categorias removidas.';paintStatus();
 void before;
}
