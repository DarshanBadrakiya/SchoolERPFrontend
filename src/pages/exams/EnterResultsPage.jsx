import { useState, useMemo, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, CheckCircle } from "lucide-react";

import {
  useGetExamByIdQuery,
  useGetExamResultsQuery,
  useBulkEnterResultsMutation,
} from "@/features/exams/examApi";
import { useGetStudentsQuery } from "@/features/students/studentApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import LoadingSpinner from "@/components/common/LoadingSpinner";
import { toast } from "sonner";

const EnterResultsPage = () => {
  const { id: examId } = useParams();
  const navigate = useNavigate();

  const { data: examData, isLoading: examLoading } = useGetExamByIdQuery(examId);
  const exam = examData?.data;

  const { data: existingResultsData, isLoading: existingLoading } = useGetExamResultsQuery(
    { examId, limit: 200 },
    { skip: !examId }
  );
  const existingResults = existingResultsData?.data?.results || [];

  const { data: studentsData, isLoading: studentsLoading } = useGetStudentsQuery(
    { class: exam?.class, limit: 200 },
    { skip: !exam?.class }
  );
  const allStudents = studentsData?.data?.students || [];

  // Only students in exam sections
  const students = useMemo(
    () =>
      !exam?.sections?.length
        ? allStudents
        : allStudents.filter((s) => exam.sections.includes(s.section)),
    [allStudents, exam]
  );

  const [bulkEnterResults, { isLoading: saving }] = useBulkEnterResultsMutation();

  // ── Derive initial map synchronously (no race condition) ──────────────────
  // Returns null until all data is ready, then a fully-populated map
  const initialMap = useMemo(() => {
    if (!exam?.subjects?.length || students.length === 0) return null;

    const map = {};

    // Seed from existing saved results
    existingResults.forEach((r) => {
      const sid = r.student?._id;
      if (!sid) return;
      map[sid] = {
        teacherRemarks: r.teacherRemarks || "",
        subjectResults: exam.subjects.map((sub) => {
          const saved = r.subjectResults?.find((sr) => sr.subject === sub.subject);
          return {
            subject: sub.subject,
            marksObtained: saved?.marksObtained != null ? String(saved.marksObtained) : "",
            isAbsent: saved?.isAbsent ?? false,
            remarks: saved?.remarks || "",
          };
        }),
      };
    });

    // Fill blanks for students without saved results
    students.forEach((s) => {
      if (!map[s._id]) {
        map[s._id] = {
          teacherRemarks: "",
          subjectResults: exam.subjects.map((sub) => ({
            subject: sub.subject,
            marksObtained: "",
            isAbsent: false,
            remarks: "",
          })),
        };
      }
    });

    return map;
  }, [exam, students, existingResults]);

  const [resultsMap, setResultsMap] = useState({});
  const [ready, setReady] = useState(false);

  // Seed state once from the derived map
  useEffect(() => {
    if (initialMap && !ready) {
      setResultsMap(initialMap);
      setReady(true);
    }
  }, [initialMap, ready]);

  // ── Updaters ──────────────────────────────────────────────────────────────
  const updateMark = (studentId, subjectIndex, field, value) => {
    setResultsMap((prev) => {
      const row = prev[studentId];
      if (!row) return prev;
      const subs = [...row.subjectResults];
      subs[subjectIndex] = { ...subs[subjectIndex], [field]: value };
      return { ...prev, [studentId]: { ...row, subjectResults: subs } };
    });
  };

  const updateRemarks = (studentId, value) => {
    setResultsMap((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], teacherRemarks: value },
    }));
  };

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    const results = students
      .filter((s) => {
        const r = resultsMap[s._id];
        if (!r) return false;
        return r.subjectResults.some((sr) => sr.marksObtained !== "" || sr.isAbsent);
      })
      .map((s) => {
        const r = resultsMap[s._id];
        return {
          student: s._id,
          subjectResults: r.subjectResults.map((sr) => {
            // Find the matching exam subject to get totalMarks + passingMarks
            const examSubject = exam.subjects.find((s) => s.subject === sr.subject);
            return {
              subject: sr.subject,
              marksObtained: sr.isAbsent ? 0 : Number(sr.marksObtained),
              totalMarks: examSubject?.totalMarks ?? 0,
              passingMarks: examSubject?.passingMarks ?? 0,
              isAbsent: sr.isAbsent,
              remarks: sr.remarks || undefined,
            };
          }),
          teacherRemarks: r.teacherRemarks || undefined,
        };
      });

    if (results.length === 0) {
      toast.error("Enter marks for at least one student");
      return;
    }

    try {
      await bulkEnterResults({ examId, results }).unwrap();
      toast.success(`Results saved for ${results.length} student(s)`);
      navigate(`/exams/${examId}?tab=results`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save results");
    }
  };

  // ── Guards ────────────────────────────────────────────────────────────────
  if (examLoading) return <LoadingSpinner />;
  if (!exam) return <div className="text-center py-20 text-gray-500">Exam not found.</div>;

  const dataLoading = existingLoading || studentsLoading || !ready;

  return (
    <div className="pb-24">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Enter Results</h1>
          <p className="text-sm text-gray-500">
            {exam.name} · Class {exam.class} · {exam.sections?.join(", ")}
          </p>
        </div>
      </div>

      {dataLoading ? (
        <LoadingSpinner />
      ) : students.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-400">
          No students found for Class {exam.class} / Sections: {exam.sections?.join(", ")}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table
              className="w-full"
              style={{ minWidth: `${220 + exam.subjects.length * 160 + 180}px` }}
            >
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 sticky left-0 bg-gray-50 z-10 min-w-[200px]">
                    Student
                  </th>
                  {exam.subjects.map((sub, i) => (
                    <th key={i} className="px-3 py-3 text-center min-w-[155px]">
                      <div className="text-xs font-semibold text-gray-700">{sub.subject}</div>
                      <div className="text-xs text-gray-400 font-normal">
                        / {sub.totalMarks} &nbsp;(pass: {sub.passingMarks})
                      </div>
                    </th>
                  ))}
                  <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 min-w-[180px]">
                    Teacher Remarks
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {students.map((student) => {
                  const user = student.user || {};
                  const row = resultsMap[student._id] || {
                    teacherRemarks: "",
                    subjectResults: [],
                  };
                  const hasExisting = existingResults.some(
                    (er) => er.student?._id === student._id
                  );

                  return (
                    <tr key={student._id} className="hover:bg-gray-50/50">
                      {/* Student */}
                      <td className="px-4 py-3 sticky left-0 bg-white z-10">
                        <div className="flex items-center gap-2">
                          {hasExisting && (
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {user.firstName} {user.lastName}
                            </p>
                            <p className="text-xs text-gray-400">{student.admissionNumber}</p>
                          </div>
                        </div>
                      </td>

                      {/* Subject cells */}
                      {exam.subjects.map((sub, sIdx) => {
                        // Always safe — fallback to blank if somehow missing
                        const sr = row.subjectResults[sIdx] ?? {
                          marksObtained: "",
                          isAbsent: false,
                          remarks: "",
                        };

                        return (
                          <td key={sIdx} className="px-3 py-2">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <Input
                                  type="number"
                                  min={0}
                                  max={sub.totalMarks}
                                  className={`h-8 text-xs w-20 text-center ${
                                    sr.isAbsent ? "opacity-40" : ""
                                  }`}
                                  placeholder="Marks"
                                  disabled={sr.isAbsent}
                                  value={sr.marksObtained}
                                  onChange={(e) =>
                                    updateMark(student._id, sIdx, "marksObtained", e.target.value)
                                  }
                                />
                                <label className="flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    className="w-3.5 h-3.5 rounded"
                                    checked={sr.isAbsent}
                                    onChange={(e) =>
                                      updateMark(
                                        student._id,
                                        sIdx,
                                        "isAbsent",
                                        e.target.checked
                                      )
                                    }
                                  />
                                  <span className="text-xs text-gray-500">Abs</span>
                                </label>
                              </div>

                              {/* Live pass/fail hint */}
                              {!sr.isAbsent && sr.marksObtained !== "" && (
                                <p
                                  className={`text-xs font-medium ${
                                    Number(sr.marksObtained) >= sub.passingMarks
                                      ? "text-emerald-600"
                                      : "text-red-500"
                                  }`}
                                >
                                  {(
                                    (Number(sr.marksObtained) / sub.totalMarks) *
                                    100
                                  ).toFixed(0)}
                                  %{" "}
                                  {Number(sr.marksObtained) >= sub.passingMarks ? "✓" : "✗"}
                                </p>
                              )}
                            </div>
                          </td>
                        );
                      })}

                      {/* Remarks */}
                      <td className="px-3 py-2">
                        <Input
                          className="h-8 text-xs"
                          placeholder="Optional remarks..."
                          value={row.teacherRemarks}
                          onChange={(e) => updateRemarks(student._id, e.target.value)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sticky save bar */}
      <div className="fixed bottom-0 left-64 right-0 bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-between z-10">
        <p className="text-xs text-gray-500">
          {students.length} student{students.length !== 1 ? "s" : ""} · {exam.subjects.length}{" "}
          subject{exam.subjects.length !== 1 ? "s" : ""} ·{" "}
          {existingResults.length} result{existingResults.length !== 1 ? "s" : ""} already saved
        </p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || dataLoading} className="min-w-[120px]">
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Saving...
              </span>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" /> Save Results
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EnterResultsPage;