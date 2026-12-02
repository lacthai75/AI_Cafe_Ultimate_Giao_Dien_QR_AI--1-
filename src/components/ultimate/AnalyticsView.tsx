"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, Bot, ChartNoAxesCombined, Lightbulb, PackageOpen, Sparkles, WandSparkles } from "lucide-react";
import { forecastDaily, businessInsights, replenishment } from "@/lib/analytics";
import { formatNumber, formatVND } from "@/lib/format";
import { useStore } from "@/store/AppStore";

function ForecastChart({ values }: { values: ReturnType<typeof forecastDaily> }) {
  const max = Math.max(1, ...values.map(p => p.actual ?? p.forecast ?? 0));
  const height = 184; const width = 840; const pad = 18;
  function coords(series: "actual" | "forecast") {
    return values.map((p, i) => ({ x: pad + i * ((width - 2 * pad) / (values.length - 1)), y: height - pad - ((p[series] ?? 0) / max) * (height - 2 * pad), value: p[series] })).filter(p => p.value !== null);
  }
  const actual = coords("actual"); const future = coords("forecast");
  const join = [...actual.slice(-1), ...future];
  const str = (arr: typeof actual) => arr.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  return <div className="u-chart"><div className="u-chart-legend"><span><i className="u-dot-real"/> Dữ liệu ghi nhận</span><span><i className="u-dot-forecast"/> Dự báo baseline</span></div><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Biểu đồ doanh thu 14 ngày và dự báo 7 ngày" preserveAspectRatio="none"><defs><linearGradient id="areaGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#d58b54" stopOpacity=".22"/><stop offset="1" stopColor="#d58b54" stopOpacity="0"/></linearGradient></defs>{[0.25, 0.5, 0.75].map(f => <line key={f} x1="0" x2={width} y1={height * f} y2={height * f} stroke="#e9e7e1" strokeDasharray="3 5"/>)}<polygon fill="url(#areaGradient)" points={`${actual[0].x},${height} ${str(actual)} ${actual[actual.length-1].x},${height}`}/><polyline points={str(actual)} fill="none" stroke="#d58b54" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/><polyline points={str(join)} fill="none" stroke="#638d91" strokeDasharray="9 6" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round"/><line x1={actual[actual.length-1].x + 17} x2={actual[actual.length-1].x + 17} y1="0" y2={height} stroke="#b6c6bd" strokeDasharray="4 5"/></svg><div className="u-chart-labels"><span>14 ngày trước</span><span>Hôm nay</span><span>+7 ngày</span></div></div>;
}
function Answer({ question, data }: { question: string; data: ReturnType<typeof businessInsights> }) {
  if (question.includes("món")) return <span>Món bán chạy trong 7 ngày: <strong>{data.best?.name ?? "Chưa có dữ liệu"}</strong>{data.best ? ` (${data.best.qty} sản phẩm)` : ""}. Đây là thống kê, không phải dự báo.</span>;
  if (question.includes("kho")) return <span>Đang có <strong>{data.needs.length} nguyên liệu</strong> được đề xuất bổ sung cho 7 ngày tới dựa trên tốc độ tiêu hao trong dữ liệu hiện có. {data.needs[0] ? `Ưu tiên: ${data.needs[0].name}.` : "Tồn kho hiện chưa có cảnh báo đề xuất."}</span>;
  return <span>Doanh thu 7 ngày vừa qua <strong>{formatVND(data.revenue)}</strong> từ {data.orders} hóa đơn. Baseline 7 ngày tới: <strong>{formatVND(data.expected)}</strong>. Đây là ước lượng theo cùng thứ tuần trước, chưa phải mô hình AI được huấn luyện.</span>;
}
export function AnalyticsView() {
  const { data } = useStore();
  const [question, setQuestion] = useState("Doanh thu 7 ngày và dự báo tuần tới?");
  const points = useMemo(() => forecastDaily(data.invoices), [data.invoices]);
  const insights = useMemo(() => businessInsights(data), [data]);
  const needs = useMemo(() => replenishment(data), [data]);
  return <div className="ultimate-page"><div className="u-heading"><div><span className="u-eyebrow">BUSINESS INTELLIGENCE / BẢN THỬ NGHIỆM</span><h1>AI Analytics <span>✦</span></h1><p>Phân tích hiệu suất kinh doanh, dự báo cơ sở và đề xuất nhập nguyên liệu.</p></div><Link href="/bao-cao" className="u-btn u-btn-outline"><ChartNoAxesCombined size={17}/> Báo cáo chi tiết</Link></div>
  <div className="u-panel u-notice"><Sparkles size={19}/><div><strong>Phân tích minh bạch:</strong> phiên bản này dùng thuật toán thống kê đơn giản, <strong>chưa phải mô hình AI/ML được huấn luyện</strong> và chưa có chatbot LLM. Dữ liệu khởi tạo là dữ liệu mẫu {insights.sampleDays} ngày, không dùng dự báo này để quyết định mua hàng thật.</div></div>
  <div className="u-metric-grid"><div className="u-metric"><span>DOANH THU 7 NGÀY</span><strong>{formatVND(insights.revenue)}</strong><small>Ghi nhận từ {insights.orders} hóa đơn</small></div><div className="u-metric"><span>DỰ BÁO 7 NGÀY TỚI</span><strong>{formatVND(insights.expected)}</strong><small>Baseline theo thứ tuần trước</small></div><div className="u-metric"><span>NGUYÊN LIỆU CẦN XEM XÉT</span><strong>{insights.needs.length}</strong><small>Đề xuất cho 7 ngày tới</small></div></div>
  <div className="u-analytics-grid"><div className="u-panel u-padding"><div className="u-panel-heading"><div><span className="u-eyebrow">DOANH THU & DỰ BÁO</span><h2>Biến động 21 ngày</h2></div><span className="u-tag">Baseline · 7 ngày tới</span></div><ForecastChart values={points}/><p className="u-chart-info">Đường liền: doanh thu đã ghi nhận. Đường đứt: số dự báo từ cùng thứ tuần trước (hoặc trung bình khi thiếu dữ liệu).</p></div><div className="u-panel u-padding"><div className="u-panel-heading"><div><span className="u-eyebrow">ĐỀ XUẤT CHO QUẢN LÝ</span><h2>Hành động ưu tiên</h2></div><PackageOpen size={21}/></div>{needs.slice(0, 5).map(item => <div className="u-replenish" key={item.id}><div><strong>{item.name}</strong><small>Hiện còn {formatNumber(item.stock)} {item.unit}</small></div><span className={item.buy ? "u-tag u-tag-warning" : "u-tag"}>{item.buy ? `+${formatNumber(item.buy)} ${item.unit}` : "Đủ mức"}</span></div>)}<Link className="u-ghost-link" href="/kho">Mở quản lý tồn kho <ArrowUpRight size={15}/></Link></div></div>
  <div className="u-panel u-padding u-assistant"><div className="u-assistant-top"><div className="u-assistant-avatar"><Bot size={23}/></div><div><span className="u-eyebrow">BUSINESS ASSISTANT · CHƯA DÙNG LLM</span><h2>Hỏi nhanh dữ liệu quán</h2></div></div><p>Chọn câu hỏi có sẵn để xem câu trả lời tính trực tiếp từ số liệu. Không gửi thông tin sang dịch vụ AI ngoài.</p><div className="u-questions">{["Doanh thu 7 ngày và dự báo tuần tới?", "Món nào bán chạy nhất tuần này?", "Kho cần nhập thêm gì?"].map(q => <button key={q} onClick={() => setQuestion(q)} className={q === question ? "active" : ""}>{q}</button>)}</div><div className="u-answer"><WandSparkles size={20}/><div><strong>Phân tích nhanh</strong><p><Answer question={question} data={insights}/></p></div></div></div>
  </div>;
}
