import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const timetableApi = createApi({
  reducerPath: "timetableApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["Timetable"],
  endpoints: (builder) => ({
    getAllTimetables: builder.query({
      query: (params = {}) => ({ url: "/timetable", params }),
      providesTags: ["Timetable"],
    }),
    getTimetableById: builder.query({
      query: (id) => `/timetable/${id}`,
      providesTags: (r, e, id) => [{ type: "Timetable", id }],
    }),
    getActiveTimetable: builder.query({
      query: ({ class: cls, section, academicYear }) => ({
        url: "/timetable/active",
        params: { class: cls, section, academicYear },
      }),
      providesTags: ["Timetable"],
    }),
    getTodaySchedule: builder.query({
      query: ({ class: cls, section }) => ({
        url: "/timetable/today",
        params: { class: cls, section },
      }),
    }),
    getTeacherTimetable: builder.query({
      query: (teacherId) => `/timetable/teacher/${teacherId}`,
      providesTags: ["Timetable"],
    }),
    createTimetable: builder.mutation({
      query: (body) => ({ url: "/timetable", method: "POST", body }),
      invalidatesTags: ["Timetable"],
    }),
    updateTimetable: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/timetable/${id}`, method: "PUT", body }),
      invalidatesTags: ["Timetable"],
    }),
    updateDaySchedule: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/timetable/${id}/day`, method: "PATCH", body }),
      invalidatesTags: (r, e, { id }) => [{ type: "Timetable", id }],
    }),
    deactivateTimetable: builder.mutation({
      query: (id) => ({ url: `/timetable/${id}/deactivate`, method: "PATCH" }),
      invalidatesTags: ["Timetable"],
    }),
    deleteTimetable: builder.mutation({
      query: (id) => ({ url: `/timetable/${id}`, method: "DELETE" }),
      invalidatesTags: ["Timetable"],
    }),
  }),
});

export const {
  useGetAllTimetablesQuery,
  useGetTimetableByIdQuery,
  useGetActiveTimetableQuery,
  useGetTodayScheduleQuery,
  useGetTeacherTimetableQuery,
  useCreateTimetableMutation,
  useUpdateTimetableMutation,
  useUpdateDayScheduleMutation,
  useDeactivateTimetableMutation,
  useDeleteTimetableMutation,
} = timetableApi;