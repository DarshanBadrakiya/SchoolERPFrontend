import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const academicApi = createApi({
  reducerPath: "academicApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["AcademicYear", "Class", "Subject"],
  endpoints: (builder) => ({

    // ── Academic Years ─────────────────────────────────────
    getAllAcademicYears: builder.query({
      query: () => "/academic/years",
      providesTags: ["AcademicYear"],
    }),
    getAcademicYearById: builder.query({
      query: (id) => `/academic/years/${id}`,
      providesTags: (r, e, id) => [{ type: "AcademicYear", id }],
    }),
    getActiveAcademicYear: builder.query({
      query: () => "/academic/years/active",
      providesTags: ["AcademicYear"],
    }),
    createAcademicYear: builder.mutation({
      query: (body) => ({ url: "/academic/years", method: "POST", body }),
      invalidatesTags: ["AcademicYear"],
    }),
    updateAcademicYear: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/academic/years/${id}`, method: "PUT", body }),
      invalidatesTags: ["AcademicYear"],
    }),
    setActiveAcademicYear: builder.mutation({
      query: (id) => ({ url: `/academic/years/${id}/activate`, method: "PATCH" }),
      invalidatesTags: ["AcademicYear"],
    }),
    addHoliday: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/academic/years/${id}/holidays`, method: "POST", body }),
      invalidatesTags: ["AcademicYear"],
    }),
    removeHoliday: builder.mutation({
      query: ({ yearId, holidayId }) => ({
        url: `/academic/years/${yearId}/holidays/${holidayId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AcademicYear"],
    }),
    deleteAcademicYear: builder.mutation({
      query: (id) => ({ url: `/academic/years/${id}`, method: "DELETE" }),
      invalidatesTags: ["AcademicYear"],
    }),

    // ── Classes ────────────────────────────────────────────
    getAllClasses: builder.query({
      query: (params = {}) => ({ url: "/academic/classes", params }),
      providesTags: ["Class"],
    }),
    getClassById: builder.query({
      query: (id) => `/academic/classes/${id}`,
      providesTags: (r, e, id) => [{ type: "Class", id }],
    }),
    createClass: builder.mutation({
      query: (body) => ({ url: "/academic/classes", method: "POST", body }),
      invalidatesTags: ["Class"],
    }),
    updateClass: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/academic/classes/${id}`, method: "PUT", body }),
      invalidatesTags: ["Class"],
    }),
    addSection: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/academic/classes/${id}/sections`, method: "POST", body }),
      invalidatesTags: ["Class"],
    }),
    removeSection: builder.mutation({
      query: ({ classId, sectionId }) => ({
        url: `/academic/classes/${classId}/sections/${sectionId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Class"],
    }),
    deleteClass: builder.mutation({
      query: (id) => ({ url: `/academic/classes/${id}`, method: "DELETE" }),
      invalidatesTags: ["Class"],
    }),

    // ── Subjects ───────────────────────────────────────────
    getAllSubjects: builder.query({
      query: (params = {}) => ({ url: "/academic/subjects", params }),
      providesTags: ["Subject"],
    }),
    getSubjectById: builder.query({
      query: (id) => `/academic/subjects/${id}`,
      providesTags: (r, e, id) => [{ type: "Subject", id }],
    }),
    createSubject: builder.mutation({
      query: (body) => ({ url: "/academic/subjects", method: "POST", body }),
      invalidatesTags: ["Subject"],
    }),
    updateSubject: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/academic/subjects/${id}`, method: "PUT", body }),
      invalidatesTags: ["Subject"],
    }),
    assignTeacherToSubject: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/academic/subjects/${id}/teachers`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Subject"],
    }),
    removeTeacherFromSubject: builder.mutation({
      query: ({ subjectId, teacherId }) => ({
        url: `/academic/subjects/${subjectId}/teachers/${teacherId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Subject"],
    }),
    deleteSubject: builder.mutation({
      query: (id) => ({ url: `/academic/subjects/${id}`, method: "DELETE" }),
      invalidatesTags: ["Subject"],
    }),
  }),
});

export const {
  useGetAllAcademicYearsQuery,
  useGetAcademicYearByIdQuery,
  useGetActiveAcademicYearQuery,
  useCreateAcademicYearMutation,
  useUpdateAcademicYearMutation,
  useSetActiveAcademicYearMutation,
  useAddHolidayMutation,
  useRemoveHolidayMutation,
  useDeleteAcademicYearMutation,
  useGetAllClassesQuery,
  useGetClassByIdQuery,
  useCreateClassMutation,
  useUpdateClassMutation,
  useAddSectionMutation,
  useRemoveSectionMutation,
  useDeleteClassMutation,
  useGetAllSubjectsQuery,
  useGetSubjectByIdQuery,
  useCreateSubjectMutation,
  useUpdateSubjectMutation,
  useAssignTeacherToSubjectMutation,
  useRemoveTeacherFromSubjectMutation,
  useDeleteSubjectMutation,
} = academicApi;