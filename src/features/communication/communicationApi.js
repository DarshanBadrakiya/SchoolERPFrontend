import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const communicationApi = createApi({
  reducerPath: "communicationApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.accessToken;
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ["Announcement", "Message"],
  endpoints: (builder) => ({

    // ── Announcements ──────────────────────────────────────
    getAllAnnouncements: builder.query({
      query: (params = {}) => ({ url: "/communication/announcements", params }),
      providesTags: ["Announcement"],
    }),
    getAnnouncementById: builder.query({
      query: (id) => `/communication/announcements/${id}`,
      providesTags: (r, e, id) => [{ type: "Announcement", id }],
    }),
    getUnreadAnnouncementCount: builder.query({
      query: () => "/communication/announcements/unread-count",
      providesTags: ["Announcement"],
    }),
    createAnnouncement: builder.mutation({
      query: (body) => ({ url: "/communication/announcements", method: "POST", body }),
      invalidatesTags: ["Announcement"],
    }),
    updateAnnouncement: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/communication/announcements/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Announcement"],
    }),
    togglePin: builder.mutation({
      query: (id) => ({ url: `/communication/announcements/${id}/pin`, method: "PATCH" }),
      invalidatesTags: ["Announcement"],
    }),
    deleteAnnouncement: builder.mutation({
      query: (id) => ({ url: `/communication/announcements/${id}`, method: "DELETE" }),
      invalidatesTags: ["Announcement"],
    }),

    // ── Messages ───────────────────────────────────────────
    getInbox: builder.query({
      query: (params = {}) => ({ url: "/communication/messages/inbox", params }),
      providesTags: ["Message"],
    }),
    getSentMessages: builder.query({
      query: (params = {}) => ({ url: "/communication/messages/sent", params }),
      providesTags: ["Message"],
    }),
    getMessageById: builder.query({
      query: (id) => `/communication/messages/${id}`,
      providesTags: (r, e, id) => [{ type: "Message", id }],
    }),
    getThreadMessages: builder.query({
      query: (threadId) => `/communication/messages/thread/${threadId}`,
      providesTags: ["Message"],
    }),
    getUnreadMessageCount: builder.query({
      query: () => "/communication/messages/unread-count",
      providesTags: ["Message"],
    }),
    sendMessage: builder.mutation({
      query: (body) => ({ url: "/communication/messages", method: "POST", body }),
      invalidatesTags: ["Message"],
    }),
    deleteMessage: builder.mutation({
      query: (id) => ({ url: `/communication/messages/${id}`, method: "DELETE" }),
      invalidatesTags: ["Message"],
    }),
  }),
});

export const {
  useGetAllAnnouncementsQuery,
  useGetAnnouncementByIdQuery,
  useGetUnreadAnnouncementCountQuery,
  useCreateAnnouncementMutation,
  useUpdateAnnouncementMutation,
  useTogglePinMutation,
  useDeleteAnnouncementMutation,
  useGetInboxQuery,
  useGetSentMessagesQuery,
  useGetMessageByIdQuery,
  useGetThreadMessagesQuery,
  useGetUnreadMessageCountQuery,
  useSendMessageMutation,
  useDeleteMessageMutation,
} = communicationApi;