import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const attendanceApi = createApi({
  reducerPath: "attendanceApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["Attendance"],
  endpoints: (builder) => ({

    getAttendance: builder.query({
      query: (params) => ({ url: "/attendance", params }),
      providesTags: [{ type: "Attendance", id: "LIST" }],
    }),

    getAttendanceById: builder.query({
      query: (id) => `/attendance/${id}`,
      providesTags: (result, error, id) => [{ type: "Attendance", id }],
    }),

    getTodayAttendance: builder.query({
      query: (params) => ({ url: "/attendance/today", params }),
      providesTags: [{ type: "Attendance", id: "TODAY" }],
    }),

    getStudentAttendanceReport: builder.query({
      query: ({ studentId, ...params }) => ({
        url: `/attendance/student/${studentId}/report`,
        params,
      }),
      providesTags: (result, error, { studentId }) => [
        { type: "Attendance", id: `STUDENT_${studentId}` },
      ],
    }),

    markAttendance: builder.mutation({
      query: (body) => ({ url: "/attendance", method: "POST", body }),
      invalidatesTags: [
        { type: "Attendance", id: "LIST" },
        { type: "Attendance", id: "TODAY" },
      ],
    }),

    updateAttendance: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/attendance/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Attendance", id },
        { type: "Attendance", id: "LIST" },
        { type: "Attendance", id: "TODAY" },
      ],
    }),
  }),
});

export const {
  useGetAttendanceQuery,
  useGetAttendanceByIdQuery,
  useGetTodayAttendanceQuery,
  useGetStudentAttendanceReportQuery,
  useMarkAttendanceMutation,
  useUpdateAttendanceMutation,
} = attendanceApi;