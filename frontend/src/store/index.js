import { configureStore } from "@reduxjs/toolkit";
import { erpApi } from "./api";
import authReducer from "./authSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    [erpApi.reducerPath]: erpApi.reducer,
  },
  middleware: (getDefault) => getDefault().concat(erpApi.middleware),
});
