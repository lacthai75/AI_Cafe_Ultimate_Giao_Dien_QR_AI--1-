"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui";
import { addDays, formatDate, toISODate, todayISO } from "@/lib/format";
import { useStore } from "@/store/AppStore";

export function AttendanceTab() {
  const { data, setAttendance } = useStore();
  const [date, setDate] = useState(todayISO());
  const shift = (n: number) => setDate(toISODate(addDays(new Date(date + "T00:00:00"), n)));
  const active = data.employees.filter((e) => e.active);

  return (
    <>
      <div className="toolbar">
        <button className="btn btn-icon" onClick={() => shift(-1)} aria-label="Ngày trước"><ChevronLeft size={16} /></button>
        <input className="input" type="date" style={{ width: 170 }} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button className="btn btn-icon" onClick={() => shift(1)} aria-label="Ngày sau"><ChevronRight size={16} /></button>
        <span className="muted">Chấm công ngày {formatDate(date)}</span>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Vị trí</th>
                <th className="center">Số giờ làm</th>
                <th>Nhanh</th>
              </tr>
            </thead>
            <tbody>
              {active.map((e) => {
                const hours = data.attendance.find((a) => a.employeeId === e.id && a.date === date)?.hours ?? 0;
                return (
                  <tr key={e.id}>
                    <td className="strong">{e.name}</td>
                    <td>{e.position}</td>
                    <td className="center">
                      <input
                        className="input"
                        style={{ width: 90, textAlign: "center" }}
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={hours}
                        onChange={(ev) => setAttendance(e.id, date, Number(ev.target.value) || 0)}
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        {[4, 6, 8].map((h) => (
                          <button key={h} className="chip" onClick={() => setAttendance(e.id, date, h)}>{h}h</button>
                        ))}
                        <button className="chip" onClick={() => setAttendance(e.id, date, 0)}>Nghỉ</button>
                        {hours > 0 ? <Badge tone="good">Có mặt</Badge> : <Badge>Vắng</Badge>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
