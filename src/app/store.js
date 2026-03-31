import { configureStore } from "@reduxjs/toolkit";
import authReducer from "@/features/auth/authSlice";
import { authApi } from "@/features/auth/authApi";
import { studentApi } from "@/features/students/studentApi";
import { teacherApi } from "@/features/teachers/teacherApi";
import { attendanceApi } from "@/features/attendance/attendanceApi";
import { feeApi } from "@/features/fees/feeApi";
import { timetableApi } from "@/features/timetable/timetableApi";
import { examApi } from "@/features/exams/examApi";
import { academicApi } from "@/features/academic/academicApi";
import { communicationApi } from "@/features/communication/communicationApi";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [authApi.reducerPath]: authApi.reducer,
    [studentApi.reducerPath]: studentApi.reducer,
    [teacherApi.reducerPath]: teacherApi.reducer,
    [attendanceApi.reducerPath]: attendanceApi.reducer,
    [feeApi.reducerPath]: feeApi.reducer,
    [timetableApi.reducerPath]: timetableApi.reducer,
    [examApi.reducerPath]: examApi.reducer,
    [academicApi.reducerPath]: academicApi.reducer,
    [communicationApi.reducerPath]: communicationApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      authApi.middleware,
      studentApi.middleware,
      teacherApi.middleware,
      attendanceApi.middleware,
      feeApi.middleware,
      timetableApi.middleware,
      examApi.middleware,
      academicApi.middleware,
      communicationApi.middleware,
    ),
});