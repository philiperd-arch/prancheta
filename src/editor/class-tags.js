// Etiquetas de turma na cor do turno: Matutino verde, Vespertino azul.
import {guessShift} from '../assembly.js';
import {SHIFTS} from '../linking.js';
import {esc} from '../render.js';

export function classTags(classes){
 const list=[...new Map((classes||[]).filter(c=>c?.name).map(c=>[c.name,c])).values()];
 return list.length?'<span class="ic-classes">'+list.map(c=>{const s=c.shift||guessShift(c.name)||'';return '<i class="'+(SHIFTS[s]?esc(s):'')+'"'+(SHIFTS[s]?' title="'+SHIFTS[s]+'"':'')+'>'+esc(c.name)+'</i>';}).join('')+'</span>':'';
}
