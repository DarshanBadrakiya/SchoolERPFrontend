import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const examApi = createApi({
  reducerPath: "examApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["Exam", "ExamResult"],
  endpoints: (builder) => ({

    // ── Exam CRUD ──────────────────────────────────────────
    getAllExams: builder.query({
      query: (params = {}) => ({ url: "/exams", params }),
      providesTags: ["Exam"],
    }),

    getExamById: builder.query({
      query: (id) => `/exams/${id}`,
      providesTags: (r, e, id) => [{ type: "Exam", id }],
    }),

    createExam: builder.mutation({
      query: (body) => ({ url: "/exams", method: "POST", body }),
      invalidatesTags: ["Exam"],
    }),

    updateExam: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/exams/${id}`, method: "PUT", body }),
      invalidatesTags: (r, e, { id }) => [{ type: "Exam", id }, "Exam"],
    }),

    deleteExam: builder.mutation({
      query: (id) => ({ url: `/exams/${id}`, method: "DELETE" }),
      invalidatesTags: ["Exam"],
    }),

    // ── Results ────────────────────────────────────────────
    // POST /exams/:id/results       → single student result
    enterResult: builder.mutation({
      query: ({ examId, ...body }) => ({
        url: `/exams/${examId}/results`,
        method: "POST",
        body,
      }),
      invalidatesTags: (r, e, { examId }) => [
        { type: "ExamResult", id: examId },
        { type: "Exam", id: examId },
      ],
    }),

    // POST /exams/:id/results/bulk  → bulk results
    bulkEnterResults: builder.mutation({
      query: ({ examId, results }) => ({
        url: `/exams/${examId}/results/bulk`,
        method: "POST",
        body: { results },
      }),
      invalidatesTags: (r, e, { examId }) => [
        { type: "ExamResult", id: examId },
        { type: "Exam", id: examId },
      ],
    }),

    // GET /exams/:id/results        → all results for an exam
    getExamResults: builder.query({
      query: ({ examId, ...params }) => ({ url: `/exams/${examId}/results`, params }),
      providesTags: (r, e, { examId }) => [{ type: "ExamResult", id: examId }],
    }),

    // GET /exams/:id/results/:studentId → one student's result for an exam
    getStudentResult: builder.query({
      query: ({ examId, studentId }) => `/exams/${examId}/results/${studentId}`,
    }),

    // GET /exams/:id/results/summary  → class result summary
    getClassResultSummary: builder.query({
      query: (examId) => `/exams/${examId}/results/summary`,
      providesTags: (r, e, id) => [{ type: "ExamResult", id }],
    }),

    // PATCH /exams/:id/publish        → publish results
    publishResults: builder.mutation({
      query: (examId) => ({ url: `/exams/${examId}/publish`, method: "PATCH" }),
      invalidatesTags: (r, e, id) => [{ type: "ExamResult", id }, { type: "Exam", id }],
    }),

    // GET /exams/student/:studentId/results → all results for a student
    getStudentAllResults: builder.query({
      query: ({ studentId, ...params }) => ({
        url: `/exams/student/${studentId}/results`,
        params,
      }),
    }),
  }),
});

export const {
  useGetAllExamsQuery,
  useGetExamByIdQuery,
  useCreateExamMutation,
  useUpdateExamMutation,
  useDeleteExamMutation,
  useEnterResultMutation,
  useBulkEnterResultsMutation,
  useGetExamResultsQuery,
  useGetStudentResultQuery,
  useGetClassResultSummaryQuery,
  usePublishResultsMutation,
  useGetStudentAllResultsQuery,
} = examApi;