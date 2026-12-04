import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  access: null,
  refresh: null,
  user: null,
  customer: null,
  hydrated: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    hydrateAuth(state) {
      if (typeof window === "undefined") return;
      try {
        const raw = JSON.parse(localStorage.getItem("fa_erp_auth") || "null");
        if (raw?.access) {
          state.access = raw.access;
          state.refresh = raw.refresh || null;
          state.user = raw.user || null;
          state.customer = raw.customer || null;
        }
      } catch {}
      state.hydrated = true;
    },
    setCredentials(state, { payload }) {
      state.access = payload.tokens?.access || payload.access || state.access;
      state.refresh = payload.tokens?.refresh || payload.refresh || state.refresh;
      if (payload.user !== undefined) state.user = payload.user;
      if (payload.customer !== undefined) state.customer = payload.customer;
      state.hydrated = true;
      if (typeof window !== "undefined") {
        localStorage.setItem("fa_erp_auth", JSON.stringify({
          access: state.access,
          refresh: state.refresh,
          user: state.user,
          customer: state.customer,
        }));
      }
    },
    logoutAuth(state) {
      state.access = null;
      state.refresh = null;
      state.user = null;
      state.customer = null;
      if (typeof window !== "undefined") {
        localStorage.removeItem("fa_erp_auth");
      }
    },
  },
});

export const { hydrateAuth, setCredentials, logoutAuth } = authSlice.actions;
export default authSlice.reducer;
