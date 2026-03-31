import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const feeApi = createApi({
  reducerPath: "feeApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["Fee", "FeeStructure", "Payment"],
  endpoints: (builder) => ({

    // ── Fee Structures ──────────────────────────────────────────
    getFeeStructures: builder.query({
      query: (params) => ({ url: "/fees/structures", params }),
      providesTags: [{ type: "FeeStructure", id: "LIST" }],
    }),
    getFeeStructureById: builder.query({
      query: (id) => `/fees/structures/${id}`,
      providesTags: (result, error, id) => [{ type: "FeeStructure", id }],
    }),
    createFeeStructure: builder.mutation({
      query: (body) => ({ url: "/fees/structures", method: "POST", body }),
      invalidatesTags: [{ type: "FeeStructure", id: "LIST" }],
    }),
    updateFeeStructure: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/fees/structures/${id}`, method: "PUT", body }),
      invalidatesTags: (result, error, { id }) => [
        { type: "FeeStructure", id },
        { type: "FeeStructure", id: "LIST" },
      ],
    }),
    deleteFeeStructure: builder.mutation({
      query: (id) => ({ url: `/fees/structures/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "FeeStructure", id: "LIST" }],
    }),

    // ── Fee Payments ────────────────────────────────────────────
    getAllPayments: builder.query({
      // GET /fees/payments
      query: (params) => ({ url: "/fees/payments", params }),
      providesTags: [{ type: "Payment", id: "LIST" }],
    }),
    getPaymentById: builder.query({
      // GET /fees/payments/:id
      query: (id) => `/fees/payments/${id}`,
      providesTags: (result, error, id) => [{ type: "Payment", id }],
    }),
    getOverdueFees: builder.query({
      // GET /fees/payments/overdue
      query: (params) => ({ url: "/fees/payments/overdue", params }),
      providesTags: [{ type: "Payment", id: "OVERDUE" }],
    }),
    getStudentFeeReport: builder.query({
      // GET /fees/payments/student/:studentId
      query: (studentId) => `/fees/payments/student/${studentId}`,
      providesTags: (result, error, id) => [{ type: "Payment", id: `STUDENT_${id}` }],
    }),
    assignFee: builder.mutation({
      // POST /fees/payments/assign  (one student at a time)
      query: (body) => ({ url: "/fees/payments/assign", method: "POST", body }),
      invalidatesTags: [
        { type: "Payment", id: "LIST" },
        { type: "Payment", id: "OVERDUE" },
      ],
    }),
    collectPayment: builder.mutation({
      // POST /fees/payments/:id/collect
      query: ({ id, ...body }) => ({
        url: `/fees/payments/${id}/collect`,
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: "Payment", id },
        { type: "Payment", id: "LIST" },
        { type: "Payment", id: "OVERDUE" },
      ],
    }),
  }),
});

export const {
  useGetFeeStructuresQuery,
  useGetFeeStructureByIdQuery,
  useCreateFeeStructureMutation,
  useUpdateFeeStructureMutation,
  useDeleteFeeStructureMutation,
  useGetAllPaymentsQuery,
  useGetPaymentByIdQuery,
  useGetOverdueFeesQuery,
  useGetStudentFeeReportQuery,
  useAssignFeeMutation,
  useCollectPaymentMutation,
} = feeApi;