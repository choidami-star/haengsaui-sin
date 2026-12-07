import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateTasks,dateOffset,progress,validEvents,demo,type Event} from './domain.ts';
test('행사 유형과 VIP 여부에 맞는 업무를 생성한다',()=>{const base=generateTasks('기타',false,'2026-12-20');const forum=generateTasks('포럼·세미나',true,'2026-12-20');assert.equal(forum.length,base.length+5);assert.equal(forum.filter(t=>t.category==='의전').length,3);assert.ok(generateTasks('기념식',false,'2026-12-20').some(t=>t.title.includes('국민의례')));assert.ok(generateTasks('주민참여 행사',false,'2026-12-20').some(t=>t.title.includes('접근성')));assert.equal(new Set(forum.map(t=>t.id)).size,forum.length);});
test('연도 경계와 윤년의 마감일을 계산한다',()=>{assert.equal(dateOffset('2026-01-01',-1),'2025-12-31');assert.equal(dateOffset('2028-03-01',-1),'2028-02-29');});
test('완료율과 빈 업무 목록을 처리한다',()=>{const e=demo()[0];e.tasks=e.tasks.slice(0,2).map((t,i)=>({...t,done:i===0}));assert.equal(progress(e),50);assert.equal(progress({...e,tasks:[]}),0);});
test('백업 구조와 중복 행사 ID를 검증한다',()=>{const data=demo();assert.equal(validEvents(data),true);assert.equal(validEvents([...data,...data]),false);assert.equal(validEvents([{name:'잘못된 백업',tasks:[],guests:[]}]),false);assert.equal(validEvents(null),false);});
