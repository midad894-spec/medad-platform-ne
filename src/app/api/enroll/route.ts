import {NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";

export async function POST(request: Request) {
  const db = await createClient();
  const {data: {user}} = await db.auth.getUser();
  if (!user) {
    return NextResponse.json({error: "يلزم تسجيل الدخول"}, {status: 401});
  }

  const body = await request.json().catch(() => ({}));
  if (typeof body.courseId !== "string") {
    return NextResponse.json({error: "معرّف الدورة غير صحيح"}, {status: 400});
  }

  const {data: course} = await db
    .from("courses")
    .select("id,enrollment_open,starts_at,ends_at,registration_closes_at")
    .eq("id", body.courseId)
    .eq("published", true)
    .eq("status", "published")
    .maybeSingle();

  if (!course) {
    return NextResponse.json({error: "الدورة غير متاحة"}, {status: 404});
  }
  const now = Date.now();
  if (course.starts_at && new Date(course.starts_at).getTime() > now) {
    return NextResponse.json({error: "لم يحن موعد فتح الدورة بعد"}, {status: 403});
  }
  if (course.ends_at && new Date(course.ends_at).getTime() < now) {
    return NextResponse.json({error: "انتهت مدة التسجيل في هذه الدورة"}, {status: 403});
  }
  if (course.registration_closes_at && new Date(course.registration_closes_at).getTime() < now) {\n    return NextResponse.json({error: "انتهت مهلة التسجيل في هذه الدورة"}, {status: 403});\n  }\n  if (course.enrollment_open === false) {
    return NextResponse.json({error: "التسجيل في هذه الدورة مغلق حاليًا"}, {status: 403});
  }

  const {error} = await db.from("enrollments").insert({
    user_id: user.id,
    student_id: user.id,
    course_id: course.id,
    status: "active",
  });

  if (error && error.code !== "23505") {
    return NextResponse.json({error: "تعذّر التسجيل"}, {status: 400});
  }
  return NextResponse.json({ok: true});
}
