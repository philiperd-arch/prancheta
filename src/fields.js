import {esc} from './render.js';
export const choices = (items,value) => items.map(([id,name])=>'<option value="'+esc(id)+'" '+(String(id)===String(value)?'selected':'')+'>'+esc(name)+'</option>').join('');
export const label = (name,control) => '<label class="field"><span>'+esc(name)+'</span>'+control+'</label>';
export const input = (name,value,type='text',attributes='') => '<input name="'+esc(name)+'" type="'+type+'" value="'+esc(value)+'" '+attributes+'>';
export const select = (name,items,value) => '<select name="'+esc(name)+'">'+choices(items,value)+'</select>';
export const area = (name,value,attributes='') => '<textarea name="'+esc(name)+'" '+attributes+'>'+esc(value)+'</textarea>';