"use client";

import { useState } from "react";
import { PageHeader, Tabs } from "@/components/ui";
import { AttendanceTab } from "./AttendanceTab";
import { EmployeesTab } from "./EmployeesTab";
import { PayrollTab } from "./PayrollTab";

type TabId = "list" | "attendance" | "payroll";

export function StaffView() {
  const [tab, setTab] = useState<TabId>("attendance");
  return (
    <>
      <PageHeader title="Nhân viên & lương" description="Hồ sơ nhân viên, chấm công theo ngày và tính lương theo giờ." />
      <Tabs
        tabs={[
          { id: "attendance", label: "Chấm công" },
          { id: "payroll", label: "Bảng lương" },
          { id: "list", label: "Hồ sơ nhân viên" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "attendance" && <AttendanceTab />}
      {tab === "payroll" && <PayrollTab />}
      {tab === "list" && <EmployeesTab />}
    </>
  );
}
