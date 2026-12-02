import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const source = fs.readFileSync(new URL('../src/server/operations.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
class ApiError extends Error { constructor(status, message) { super(message); this.status = status; } }
const mod = { exports: {} };
new Function('module', 'exports', 'require', compiled)(mod, mod.exports, (name) => name === './http' ? { ApiError } : require(name));
const { applyAction } = mod.exports;
const actor = { id: 'u1', name: 'Chủ quán', role: 'owner' };
function fixture(stock=2) {
 return { users:[{id:'u1',username:'chu',name:'Chủ',password:'',role:'owner',active:true}], ingredients:[{id:'i1',name:'Cafe',unit:'kg',stock,minStock:1,cost:100000}], products:[{id:'p1',name:'Cà phê',category:'Cà phê',price:30000,emoji:'☕',active:true,recipe:[{ingredientId:'i1',qty:.5}]}], customers:[{id:'c1',name:'A',phone:'',points:0,note:''}], suppliers:[{id:'s1',name:'NCC',phone:'',address:'',note:''}], invoices:[],stockIns:[],expenses:[],debts:[],employees:[],attendance:[] };
}
const invoice=(items, method='cash', customerId='c1')=>({type:'invoice',draft:{items,discount:0,method,customerId,table:'Bàn 1'}});
test('Server không tin giá món do client gửi', () => {
 const r=applyAction(fixture(), invoice([{productId:'p1',qty:2,price:1,name:'fake'}]), actor);
 assert.equal(r.result.total,60000);
 assert.equal(r.data.ingredients[0].stock,1);
 assert.equal(r.result.items[0].cost,50000);
 assert.equal(r.data.customers[0].points,6);
 assert.equal(r.stockLogs.length,1);
});
test('Không bán vượt kho; không sửa state gốc', () => {
 const data=fixture(.3);
 assert.throws(()=>applyAction(data,invoice([{productId:'p1',qty:1}]),actor),e=>e.status===409);
 assert.equal(data.ingredients[0].stock,.3);
});
test('Ghi nợ phải có khách; không cộng điểm trước khi trả', () => {
 assert.throws(()=>applyAction(fixture(),invoice([{productId:'p1',qty:1}], 'debt',''),actor),e=>e.status===400);
 const r=applyAction(fixture(),invoice([{productId:'p1',qty:1}],'debt','c1'),actor);
 assert.equal(r.data.customers[0].points,0);assert.equal(r.data.debts[0].amount,30000);
});
test('Không coi chuyển khoản là thanh toán khi chưa có gateway', () => {
 assert.throws(()=>applyAction(fixture(),invoice([{productId:'p1',qty:1}],'transfer'),actor),e=>e.status===422);
});
test('Nhập kho tạo lịch sử biến động',()=>{
 const r=applyAction(fixture(),{type:'stockIn',draft:{supplierId:'s1',date:'2026-11-17',lines:[{ingredientId:'i1',qty:3,cost:120000}],paid:100000,note:''}},actor);
 assert.equal(r.data.ingredients[0].stock,5);
 assert.equal(r.data.ingredients[0].cost,120000);
 assert.equal(r.data.debts[0].amount,260000);
 assert.equal(r.stockLogs[0].delta,3);
});
test('Không xóa nguyên liệu còn trong công thức',()=>{
 assert.throws(()=>applyAction(fixture(),{type:'remove',key:'ingredients',id:'i1'},actor),e=>e.status===409);
});
test('Không thể xóa chính tài khoản đang đăng nhập',()=>{
 assert.throws(()=>applyAction(fixture(),{type:'remove',key:'users',id:'u1'},actor),e=>e.status===403);
});
