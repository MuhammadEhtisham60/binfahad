"use client";
import { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "@/store";
import { hydrateAuth } from "@/store/authSlice";
import { DialogProvider } from "@/components/ui/DialogProvider";

export default function StoreProvider({ children }) {
  useEffect(() => {
    store.dispatch(hydrateAuth());
  }, []);
  return (
    <Provider store={store}>
      <DialogProvider>{children}</DialogProvider>
    </Provider>
  );
}
