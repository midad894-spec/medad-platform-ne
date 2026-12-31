export const STUDENT_DASHBOARD_SECTIONS = [
  { key: "welcome", label: "الترحيب والتعريف" },
  { key: "stats", label: "موضع مربعات الإحصاءات" },
  { key: "stats_courses", label: "مربع دوراتي" },
  { key: "stats_completed", label: "مربع الدورات المكتملة" },
  { key: "stats_certificates", label: "مربع شهاداتي" },
  { key: "stats_points", label: "مربع نقاطي" },
  { key: "initiatives", label: "المبادرات ومشاركاتي" },
  { key: "calendar", label: "التقويم العام" },
  { key: "reviews", label: "آراء المستخدمين" },
  { key: "activities", label: "أنشطة مِداد" },
  { key: "admin_leaderboard", label: "لوحة صدارة النقاط (للمدير)" },
  { key: "points", label: "سجل نقاطي" },
  { key: "tasks_projects", label: "المهام والمشروعات" },
  { key: "announcements", label: "الإعلانات والتنويهات" },
  { key: "courses", label: "الدورات" },
  { key: "certificates", label: "الشهادات" },
] as const;
export type StudentDashboardSectionKey = (typeof STUDENT_DASHBOARD_SECTIONS)[number]["key"];
