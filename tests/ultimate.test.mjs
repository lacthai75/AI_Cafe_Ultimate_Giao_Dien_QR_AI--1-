import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const cache = new Map();
function load(module) {
 const filename = path.join(process.cwd(), 'src', ...module.split('/').slice(1)) + '.ts';
 if (cache.has(module)) return cache.get(module).exports;
 const code = fs.readFileSync(filename, 'utf8');
 const js = ts.transpileModule(code, { compilerOptions: {module:ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText;
 const m = {exports: {}}; cache.set(module,m);
 const localRequire = name => name.startsWith('@/') ? load(name) : name.startsWith('.') ? load(path.posix.normalize(path.posix.join(path.posix.dirname(module), name))) : require(name);
 new Function('module','exports','require',js)(m,m.exports,localRequire);
 return m.exports;
}
const { isValidTable, isUsableQrOrigin, snapshotLines, canTransition, makeDemoOrder, makePosOrder, limitOrders, checkQrStock } = load('@/lib/qr');
const { forecastDaily, replenishment, answerAnalytics, ANALYTICS_QUICK_QUESTIONS } = load('@/lib/analytics');
const { buildSeed, mergeAddedDemoCatalog } = load('@/lib/seed');
const product = {id:'p1',name:'Cà phê sữa',price:29000,active:true,category:'Cà phê',emoji:'☕',recipe:[{ingredientId:'i1',qty:.02}]};
const fixture = () => ({ products:[product],ingredients:[{id:'i1',name:'Cà phê',stock:1,minStock:.3,cost:180000,unit:'kg'}],invoices:[{id:'x',createdAt:new Date().toISOString(),items:[{productId:'p1',name:'Cà phê sữa',price:29000,qty:2}],total:58000,method:'cash'}], users:[],customers:[],suppliers:[],stockIns:[],expenses:[],debts:[],employees:[],attendance:[] });
test('Mã bàn QR chỉ nhận bàn có trong danh sách', () => { assert.ok(isValidTable('ban-05')); assert.ok(!isValidTable('ban-99')); assert.ok(!isValidTable('../api')); });
test('QR không tạo mã trỏ về localhost hoặc đường dẫn không phải origin', () => { assert.equal(isUsableQrOrigin('http://localhost:3000'), false); assert.equal(isUsableQrOrigin('http://127.0.0.1:3000'), false); assert.equal(isUsableQrOrigin('http://192.168.1.10:3000'), true); assert.equal(isUsableQrOrigin('https://cafe.example.com'), true); assert.equal(isUsableQrOrigin('https://cafe.example.com/dat-mon'), false); });
test('Giá và tên món không lấy từ khách gửi', () => { const v = snapshotLines([product], [{productId:'p1',qty:2,price:1}]); assert.equal(v[0].price,29000); assert.equal(v[0].qty,2); });
test('Giỏ QR từ chối trùng sản phẩm và số lượng lỗi', () => { assert.throws(()=>snapshotLines([product], [{productId:'p1',qty:1},{productId:'p1',qty:1}])); assert.throws(()=>snapshotLines([product], [{productId:'p1',qty:0}])); assert.throws(()=>snapshotLines([product], [null])); });
test('Trạng thái pha chế phải theo quy trình', () => { assert.ok(canTransition('pending','preparing')); assert.ok(canTransition('ready','served')); assert.equal(canTransition('served','pending'),false); assert.equal(canTransition('pending','served'),false); });
test('Đơn QR có mã, snapshot tổng và trạng thái ban đầu', () => { const v = makeDemoOrder('ban-05',snapshotLines([product],[{productId:'p1',qty:2}]),'ít đá'); assert.equal(v.total,58000); assert.equal(v.status,'pending'); assert.equal(v.table,'ban-05'); assert.ok(v.id); });
test('Đơn POS được chuyển sang pha chế mà không trùng hóa đơn',()=>{const v=makePosOrder('ban-03',snapshotLines([product],[{productId:'p1',qty:2}]),'HD00001'); assert.equal(v.source,'pos');assert.equal(v.status,'pending');assert.equal(v.invoiceCode,'HD00001');assert.equal(v.total,58000);});
test('Dự báo baseline có 14 ngày lịch sử và 7 ngày tương lai', () => { const points = forecastDaily(fixture().invoices, new Date(), 7); assert.equal(points.length,21); assert.equal(points.filter(x => x.forecast !== null).length,7); assert.ok(points.every(x => x.forecast === null || x.forecast >= 0)); });
test('Nhu cầu nguyên liệu tính từ công thức và hóa đơn, không âm',()=>{const data=fixture(); const r=replenishment(data,7); assert.equal(r.length,1); assert.ok(r[0].usage>0); assert.ok(r[0].buy>=0);});
test('Trợ lý phân tích trả lời theo dữ liệu kho và món',()=>{const data=fixture(); assert.match(answerAnalytics(data,'Kho cần nhập gì?'),/Cần xem xét|không có/); assert.match(answerAnalytics(data,'Món nào bán chạy?'),/Top món|Chưa có/); assert.match(answerAnalytics(data,'Doanh thu hôm nay'),/Hôm nay/);});
test('Mọi câu hỏi gợi ý đều có câu trả lời phù hợp',()=>{const data=fixture(); assert.equal(ANALYTICS_QUICK_QUESTIONS.length,21); for (const question of ANALYTICS_QUICK_QUESTIONS) assert.doesNotMatch(answerAnalytics(data,question),/Bạn có thể hỏi:/);});
test('AI Analytics hướng dẫn cách thêm khách hàng có dấu và không dấu',()=>{const data=fixture(); for (const question of ['Cách thêm khách hàng?','cach them khach hang']) { const answer=answerAnalytics(data,question); assert.match(answer,/\/khach-hang/); assert.match(answer,/Họ tên và Số điện thoại/); assert.match(answer,/Lưu/); }});
test('Trợ lý phân tích đa dạng chi phí, công nợ, khách hàng, thanh toán và nhóm món',()=>{const base=fixture(); const data={...base,products:[product,{...product,id:'p2',name:'Trà đào',category:'Trà'}],invoices:[{...base.invoices[0],customerId:'c1',method:'transfer'}],customers:[{id:'c1',name:'Nguyễn An',phone:'',points:0,note:''}],expenses:[{id:'e1',date:new Date().toISOString().slice(0,10),category:'Điện',amount:12000,note:''}],debts:[{id:'d1',type:'receivable',party:'Nguyễn An',amount:50000,paid:10000,due:'',note:''}]}; assert.match(answerAnalytics(data,'Chi phí lớn nhất tháng này'),/Điện/); assert.match(answerAnalytics(data,'Công nợ phải thu'),/40[.]000đ/); assert.match(answerAnalytics(data,'Khách hàng mua nhiều nhất'),/Nguyễn An/); assert.match(answerAnalytics(data,'Thanh toán tiền mặt hay chuyển khoản'),/Chuyển khoản/); assert.match(answerAnalytics(data,'Doanh thu theo nhóm món'),/Cà phê/); assert.match(answerAnalytics(data,'Giá trị hóa đơn trung bình'),/58[.]000đ/);});
test('Trợ lý phân tích tính lương từ chấm công',()=>{const data={...fixture(),employees:[{id:'e1',name:'Nguyễn A',position:'Pha chế',phone:'',hourlyRate:30000,active:true}],attendance:[{id:'a1',employeeId:'e1',date:new Date().toISOString().slice(0,10),hours:8}]}; assert.match(answerAnalytics(data,'Tổng lương nhân viên tháng này'),/240.000đ/); assert.match(answerAnalytics(data,'Lương Nguyễn A tháng này'),/240.000đ/);});
test('Thực đơn demo có thêm đồ uống với công thức nguyên liệu hợp lệ',()=>{const data=buildSeed(); const added=data.products.filter(p=>Number(p.id.slice(1))>=15); const ingredientIds=new Set(data.ingredients.map(i=>i.id)); assert.equal(added.length,11); assert.ok(data.products.find(p=>p.id==='p14').active); assert.ok(added.every(p=>p.active && p.recipe.length && p.recipe.every(line=>ingredientIds.has(line.ingredientId))));});
test('Nâng cấp thực đơn cũ không ghi đè dữ liệu bán hàng hiện có',()=>{const seed=buildSeed(); const old={...seed,products:seed.products.filter(p=>Number(p.id.slice(1))<15),ingredients:seed.ingredients.filter(i=>Number(i.id.slice(1))<=11)}; const migrated=mergeAddedDemoCatalog(old); const repeated=mergeAddedDemoCatalog(migrated); assert.equal(migrated.products.length,seed.products.length); assert.equal(migrated.ingredients.length,seed.ingredients.length); assert.equal(repeated.products.length,migrated.products.length); assert.equal(repeated.invoices, migrated.invoices);});

test('Không xóa đơn đang xử lý khi giới hạn lịch sử',()=>{ const base=makeDemoOrder('ban-01',snapshotLines([product],[{productId:'p1',qty:1}]),''); const old=Array.from({length:5},(_,i)=>({...base,id:String(i),createdAt:new Date(i*1000).toISOString(),status:'served'})); const pending={...base,id:'pending',createdAt:new Date(9999).toISOString()}; const reduced=limitOrders([...old,pending],3); assert.equal(reduced.length,3); assert.ok(reduced.some(o=>o.id==='pending')); });

test('QR đặt món sẽ chặn thiếu kho và tính cả đơn đang chờ',()=>{ const data=fixture(); const tooMany=snapshotLines([product],[{productId:'p1',qty:20}]); assert.deepEqual(checkQrStock(data,[],tooMany), []); const pending=makeDemoOrder('ban-01',tooMany,''); assert.ok(checkQrStock(data,[pending,pending],tooMany).includes('Cà phê')); });
