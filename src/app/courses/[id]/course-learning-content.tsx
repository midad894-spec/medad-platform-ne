"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BookOpen, CheckCircle2, ChevronDown, Clock3, FileText,
  LockKeyhole, PlayCircle, Search, X, GraduationCap
} from "lucide-react";

type Module = { id: string; title: string; sort_order: number };
type Lesson = {
  id: string;
  title: string;
  module_id: string | null;
  sort_order: number;
  release_at: string | null;
  is_preview: boolean | null;
};
type Props = {
  modules: Module[];
  lessons: Lesson[];
  completedIds: string[];
  canAccessAll: boolean;
  courseId: string;
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("ar-QA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Qatar",
  }).format(new Date(value));
}

export default function CourseLearningContent({
  modules, lessons, completedIds, canAccessAll,
}: Props) {
  const [search, setSearch] = useState("");
  const completed = useMemo(() => new Set(completedIds), [completedIds]);
  const normalized = search.trim().toLocaleLowerCase("ar");

  const groups = useMemo(() => {
    const rows = modules.map((module) => ({
      id: module.id,
      title: module.title,
      lessons: lessons
        .filter((lesson) => lesson.module_id === module.id)
        .sort((a, b) => a.sort_order - b.sort_order),
    }));
    return rows
      .map((group) => ({
        ...group,
        lessons: group.lessons.filter((lesson) =>
          !normalized ||
          lesson.title.toLocaleLowerCase("ar").includes(normalized) ||
          group.title.toLocaleLowerCase("ar").includes(normalized)
        ),
      }))
      .filter((group) => group.lessons.length > 0);
  }, [modules, lessons, normalized]);

  const standaloneLessons = useMemo(() => lessons.filter((lesson) => !lesson.module_id).filter((lesson) => !normalized || lesson.title.toLocaleLowerCase("ar").includes(normalized)).sort((a, b) => a.sort_order - b.sort_order), [lessons, normalized]);

  const completedCount = lessons.filter((lesson) => completed.has(lesson.id)).length;
  const remainingCount = Math.max(lessons.length - completedCount, 0);
  const completionPercent = lessons.length
    ? Math.round((completedCount / lessons.length) * 100)
    : 0;

  return (
    <section className="course-learning-shell mt-9" dir="rtl">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 text-[11px] font-extrabold tracking-wide text-[#a1844a]">
            <GraduationCap size={15} /> رِحْلَتُكَ التَّعْلِيمِيَّة
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#173d32] sm:text-[28px]">
            محتوى الدورة
          </h2>
          <p className="mt-2 text-sm leading-7 text-stone-500">
            تظهر المحاضرات المستقلة مباشرة، وتُجمع المحاضرات داخل المراحل عند تقسيم الدورة إليها.
          </p>
        </div>

        <label className="flex h-[52px] w-full items-center gap-3 rounded-2xl border border-[#e6e4da] bg-white px-4 shadow-[0_4px_14px_rgba(30,50,35,.035)] transition focus-within:border-[#9bad96] focus-within:ring-4 focus-within:ring-[#e9efe7] sm:max-w-[340px]">
          <Search size={19} className="shrink-0 text-[#829487]" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث عن محاضرة..."
            aria-label="ابحث عن محاضرة"
            className="min-w-0 flex-1 bg-transparent text-sm text-[#294634] outline-none placeholder:text-stone-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="مسح البحث"
              className="grid h-7 w-7 place-items-center rounded-full text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
            >
              <X size={15} />
            </button>
          )}
        </label>
      </div>

      <div className="course-learning-stats mb-5 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-2xl border border-[#e9e5d9] bg-white px-3 py-3 text-center shadow-[0_3px_12px_rgba(30,50,35,.025)] sm:flex sm:items-center sm:justify-center sm:gap-2 sm:px-4">
          <span className="block text-xl font-extrabold tabular-nums text-[#294634] sm:text-lg">{lessons.length}</span>
          <span className="mt-1 block text-[10px] font-medium text-stone-500 sm:mt-0 sm:text-xs">محاضرة</span>
        </div>
        <div className="rounded-2xl border border-[#dfe9dc] bg-[#f0f5ed] px-3 py-3 text-center sm:flex sm:items-center sm:justify-center sm:gap-2 sm:px-4">
          <span className="block text-xl font-extrabold tabular-nums text-[#47734d] sm:text-lg">{completedCount}</span>
          <span className="mt-1 block text-[10px] font-bold text-[#55795a] sm:mt-0 sm:text-xs">مكتملة</span>
        </div>
        <div className="rounded-2xl border border-[#eee5d2] bg-[#faf6eb] px-3 py-3 text-center sm:flex sm:items-center sm:justify-center sm:gap-2 sm:px-4">
          <span className="block text-xl font-extrabold tabular-nums text-[#927943] sm:text-lg">{remainingCount}</span>
          <span className="mt-1 block text-[10px] font-bold text-[#927943] sm:mt-0 sm:text-xs">متبقية</span>
        </div>
      </div>

      {lessons.length > 0 && (
        <div className="course-learning-progress mb-5 flex items-center gap-3 rounded-2xl bg-[#eaf0e7] px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center justify-between gap-3 text-[11px]">
              <span className="font-bold text-[#315a3d]">إنجازك في المحاضرات</span>
              <span className="font-extrabold tabular-nums text-[#315a3d]">{completionPercent}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/90">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#b99b5a] to-[#3f7650] transition-all duration-500"
                style={{ width: completionPercent + "%" }}
              />
            </div>
          </div>
          <CheckCircle2 size={21} className="shrink-0 text-[#527b57]" />
        </div>
      )}

      {groups.length || standaloneLessons.length ? (
        <div className="space-y-3 sm:space-y-4">
          {groups.map((group, index) => {
            const groupCompleted = group.lessons.filter((lesson) => completed.has(lesson.id)).length;
            const groupPercent = group.lessons.length
              ? Math.round((groupCompleted / group.lessons.length) * 100)
              : 0;

            return (
              <details
                key={group.id}
                open={index === 0 || !!normalized}
                className="course-learning-module group overflow-hidden rounded-[22px] border border-[#e5e3d9] bg-white shadow-[0_6px_22px_rgba(23,61,44,.045)] transition-shadow open:shadow-[0_10px_28px_rgba(23,61,44,.07)]"
              >
                <summary className="course-learning-module-heading flex min-h-[94px] cursor-pointer list-none items-center justify-between gap-3 bg-gradient-to-l from-[#f2f5ef] via-[#fafbf8] to-white px-4 py-4 marker:hidden sm:px-6 [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-[#e7eee4] text-[#376347] sm:h-[54px] sm:w-[54px]">
                      <BookOpen size={23} strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-[15px] font-extrabold text-[#214632] sm:text-base">{group.title}</b>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-stone-500 sm:text-[11px]">
                        <span>{group.lessons.length} محاضرة في هذه المرحلة</span>
                        <span className="text-stone-300">•</span>
                        <span className="font-bold text-[#55795a]">{groupCompleted} مكتملة</span>
                      </span>
                      <span className="mt-2 block h-1 w-full max-w-[180px] overflow-hidden rounded-full bg-[#e5e9e1]">
                        <span className="block h-full rounded-full bg-[#6b9270]" style={{ width: groupPercent + "%" }} />
                      </span>
                    </span>
                  </span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/80 text-[#718476] shadow-sm transition group-open:rotate-180">
                    <ChevronDown size={19} />
                  </span>
                </summary>

                <div className="border-t border-[#f0eee7] px-3 sm:px-5">
                  {group.lessons.map((lesson, lessonIndex) => {
                    const done = completed.has(lesson.id);
                    const releaseLocked = !!lesson.release_at && new Date(lesson.release_at).getTime() > Date.now();
                    const accessible = canAccessAll || !!lesson.is_preview;
                    const locked = releaseLocked || !accessible;

                    return (
                      <div
                        key={lesson.id}
                        className="course-learning-lesson flex items-center gap-3 border-b border-[#f2f0ea] py-4 last:border-b-0 sm:gap-4 sm:py-[18px]"
                      >
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] sm:h-11 sm:w-11 ${
                          done ? "bg-[#eaf2e8] text-[#4b7852]" :
                          locked ? "bg-[#f5f1e7] text-[#a1844a]" :
                          "bg-[#edf2ec] text-[#376347]"
                        }`}>
                          {done ? <CheckCircle2 size={20} /> : locked ? <LockKeyhole size={18} /> : <PlayCircle size={20} />}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <b className="text-[13px] font-extrabold leading-6 text-[#294634] sm:text-sm">{lesson.title}</b>
                            {lesson.is_preview && (
                              <span className="rounded-full bg-[#f7f1e2] px-2 py-1 text-[9px] font-bold text-[#927943]">معاينة مجانية</span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-stone-400">
                            <span>المحاضرة {lessonIndex + 1}</span>
                            {done && <span className="font-bold text-[#4b7852]">أُنجزت</span>}
                            {releaseLocked && (
                              <span className="inline-flex items-center gap-1 text-[#927943]">
                                <Clock3 size={11} /> تفتح {dateLabel(lesson.release_at!)}
                              </span>
                            )}
                            {!canAccessAll && !lesson.is_preview && !releaseLocked && (
                              <span>تتطلب الالتحاق بالدورة</span>
                            )}
                          </div>
                        </div>

                        {locked ? (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#f7f5ef] px-2.5 py-2.5 text-[10px] font-bold text-[#927943] sm:px-3">
                            {releaseLocked ? <Clock3 size={13} /> : <LockKeyhole size={13} />}
                            <span>{releaseLocked ? "مغلقة" : "مقفلة"}</span>
                          </span>
                        ) : (
                          <Link
                            href={`/learn/${lesson.id}`}
                            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#174832] px-3 text-[10px] font-extrabold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#245d40] hover:shadow-md active:translate-y-0 sm:gap-2 sm:px-4 sm:text-[11px]"
                          >
                            <PlayCircle size={15} />
                            {done ? "مراجعة" : "مشاهدة"}
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </div>
      ) : null}

      {standaloneLessons.length > 0 && (
        <div className="course-learning-standalone mt-4 space-y-3" aria-label="محاضرات مستقلة">
          {standaloneLessons.map((lesson, lessonIndex) => {
            const done = completed.has(lesson.id);
            const releaseLocked = !!lesson.release_at && new Date(lesson.release_at).getTime() > Date.now();
            const accessible = canAccessAll || !!lesson.is_preview;
            const locked = releaseLocked || !accessible;
            return (
              <article key={lesson.id} className="flex items-center gap-3 rounded-[20px] border border-[#e5e3d9] bg-white px-4 py-4 shadow-[0_4px_16px_rgba(23,61,44,.035)] sm:gap-4 sm:px-5">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[14px] ${done ? "bg-[#eaf2e8] text-[#4b7852]" : locked ? "bg-[#f5f1e7] text-[#a1844a]" : "bg-[#edf2ec] text-[#376347]"}`}>
                  {done ? <CheckCircle2 size={20}/> : locked ? <LockKeyhole size={18}/> : <PlayCircle size={20}/>}
                </span>
                <div className="min-w-0 flex-1">
                  <b className="block text-[13px] font-extrabold leading-6 text-[#294634] sm:text-sm">{lesson.title}</b>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-stone-400">
                    <span>المحاضرة {lessonIndex + 1}</span>
                    {done && <span className="font-bold text-[#4b7852]">أُنجزت</span>}
                    {releaseLocked && <span className="inline-flex items-center gap-1 text-[#927943]"><Clock3 size={11}/> تفتح {dateLabel(lesson.release_at!)}</span>}
                    {!canAccessAll && !lesson.is_preview && !releaseLocked && <span>تتطلب الالتحاق بالدورة</span>}
                  </div>
                </div>
                {locked ? <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#f7f5ef] px-2.5 py-2.5 text-[10px] font-bold text-[#927943]">{releaseLocked?<Clock3 size={13}/>:<LockKeyhole size={13}/>}<span>{releaseLocked?"مغلقة":"مقفلة"}</span></span> : <Link href={`/learn/${lesson.id}`} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#174832] px-3 text-[10px] font-extrabold text-white shadow-sm sm:px-4 sm:text-[11px]"><PlayCircle size={15}/>{done?"مراجعة":"مشاهدة"}</Link>}
              </article>
            );
          })}
        </div>
      )}

      {!groups.length && !standaloneLessons.length && (
        <div className="rounded-[22px] border border-dashed border-[#dddccc] bg-white px-5 py-14 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#f1f4ed] text-[#65816a]">
            <FileText size={26} />
          </span>
          <b className="mt-4 block text-sm font-extrabold text-[#294634]">
            {search ? "لا توجد محاضرات أو مراحل تطابق بحثك" : "سيُضاف محتوى الدورة قريبًا"}
          </b>
          <p className="mt-2 text-xs leading-6 text-stone-500">
            {search ? "جرّب كلمة بحث أخرى أو امسح البحث لعرض جميع المحاضرات." : "ستظهر الوحدات والمحاضرات هنا فور نشرها."}
          </p>
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="mt-4 rounded-xl bg-[#174832] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#245d40]"
            >
              عرض جميع المحاضرات
            </button>
          )}
        </div>
      )}
    </section>
  );
}
