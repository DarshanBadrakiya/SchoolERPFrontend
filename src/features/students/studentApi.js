// src/features/students/studentApi.js — REPLACE ENTIRELY
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { setCredentials, logout } from "../auth/authSlice";

const baseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_BASE_URL,
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);
  if (result?.error?.status === 401) {
    const refreshResult = await baseQuery(
      { url: "/auth/refresh-token", method: "POST" },
      api, extraOptions
    );
    if (refreshResult?.data?.data?.accessToken) {
      const user = api.getState().auth.user;
      api.dispatch(setCredentials({ user, accessToken: refreshResult.data.data.accessToken }));
      result = await baseQuery(args, api, extraOptions);
    } else {
      api.dispatch(logout());
    }
  }
  return result;
};

export const studentApi = createApi({
  reducerPath: "studentApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Student"],
  endpoints: (builder) => ({
    getStudents: builder.query({
      query: (params) => ({ url: "/students", params }),
      providesTags: ["Student"],
    }),
    getMyStudent: builder.query({
      query: () => "/students/me",
      providesTags: ["MyStudent"],
    }),
    getStudentById: builder.query({
      query: (id) => `/students/${id}`,
      providesTags: (result, error, id) => [{ type: "Student", id }],
    }),
    createStudent: builder.mutation({
      query: (data) => ({ url: "/students", method: "POST", body: data }),
      invalidatesTags: ["Student"],
    }),
    updateStudent: builder.mutation({
      query: ({ id, ...data }) => ({ url: `/students/${id}`, method: "PUT", body: data }),
      invalidatesTags: (result, error, { id }) => [{ type: "Student", id }],
    }),
    deleteStudent: builder.mutation({
      query: (id) => ({ url: `/students/${id}`, method: "DELETE" }),
      invalidatesTags: ["Student"],
    }),
  }),
});

export const {
  useGetStudentsQuery,
  useGetMyStudentQuery,
  useGetStudentByIdQuery,
  useCreateStudentMutation,
  useUpdateStudentMutation,
  useDeleteStudentMutation,
} = studentApi;