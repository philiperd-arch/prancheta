// Horário de Brasília: o dia só vira à meia-noite daqui, no aparelho e no servidor.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dayOf} from '../src/clock.js';
import {inviteStatus} from '../src/requests.js';

test('o dia vira à 0:00 de Brasília, e não às 21:00',()=>{
 assert.equal(dayOf('2026-12-27T00:30:00Z'),'2026-12-26');
 assert.equal(dayOf('2026-12-27T02:59:59Z'),'2026-12-26');
 assert.equal(dayOf('2026-12-27T03:00:00Z'),'2026-12-27');
 const inv={token:'t',active:true,expires_at:'2026-12-26'};
 assert.notEqual(inviteStatus(inv,[],dayOf('2026-12-27T02:59:59Z')),'expired');
 assert.equal(inviteStatus(inv,[],dayOf('2026-12-27T03:00:00Z')),'expired');
});

const lib=await import(process.env.PGLITE||'@electric-sql/pglite').catch(()=>null);
test('no servidor, toda função que confere a validade usa Brasília',{skip:!lib&&'sem PGlite'},async()=>{
 const db=new lib.PGlite();
 await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth to anon, authenticated;
  create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;`);
 const sql=await readFile(new URL('../supabase.sql',import.meta.url),'utf8');
 await db.exec(sql);await db.exec(sql);
 const r=(await db.query("select proname, coalesce(proconfig::text,'') cfg from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and prosrc like '%current_date%'")).rows;
 assert.equal(r.length,6);
 for(const f of r)assert.match(f.cfg,/TimeZone=America\/Sao_Paulo/i,f.proname);
 // A mesma configuração, num relógio parado às 21:30 de Brasília.
 const d=(await db.query("select ('2026-12-27 00:30+00'::timestamptz at time zone 'America/Sao_Paulo')::date::text d")).rows[0].d;
 assert.equal(d,'2026-12-26');
 // O link que vale até hoje abre; o de ontem, não. O servidor em si continua em outro fuso.
 await db.exec("set timezone='Pacific/Kiritimati'");
 const T='a'.repeat(43),get=async n=>{await db.query("insert into public.question_invites (token,name,email,expires_at) values ($1,'Ana','a@x.br',(now() at time zone 'America/Sao_Paulo')::date+$2::int) on conflict (token) do update set expires_at=excluded.expires_at",[T,n]);return (await db.query('select public.invite_get($1) v',[T])).rows[0].v;};
 assert.equal((await get(0)).expired,undefined);
 assert.equal((await get(-1)).expired,true);
 await db.close();
});
