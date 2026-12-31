export const STUDENT_DASHBOARD_SECTIONS = [
  { key: "welcome", label: "الترحيب والتعريف" },
  { key: "stats", label: "ملخص الإحصاءات" },
  { key: "initiatives", label: "استكشاف المبادرات" },
  { key: "calendar", label: "التقويم" },
  { key: "reviews", label: "آراء المستخدمين" },
  { key: "activities", label: "أنشطة مِداد" },
  { key: "admin_leaderboard", label: "لوحة الصدارة (للمدير)" },
  { key: "points", label: "سجل النقاط" },
  { key: "tasks_projects", label: "المهام والمشروعات" },
  { key: "announcements", label: "الإعلانات والتنويهات" },
  { key: "my_initiatives", label: "مبادراتي" },
  { key: "courses_certificates", label: "الدورات والشهادات" },
] as const;

export type StudentDashboardSectionKey =
  (typeof STUDENT_DASHBOARD_SECTIONS)[number]["key"];
