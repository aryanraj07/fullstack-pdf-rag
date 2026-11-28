"use client";

import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "react-hot-toast";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import React, { useState } from "react";
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60,
        // staleTime: 1000,
        refetchOnWindowFocus: false,
        // With SSR, we usually want to set some default staleTime
        // above 0 to avoid refetching immediately on the client
        // staleTime: 60 * 1000,
      },
    },
  });
}
export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => makeQueryClient());

  // useEffect(() => {
  //   if (typeof window !== "undefined") {
  //     window.__TANSTACK_QUERY_CLIENT__ = queryClient;
  //   }
  // }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {children}

      <Toaster
        position="top-center"
        toastOptions={{
          duration: 2000,
          style: {
            background: "#222",
            color: "#fff",
            borderRadius: "12px",
            fontSize: "14px",
          },
        }}
      />

      <ReactQueryDevtools initialIsOpen position="right" />
    </QueryClientProvider>
  );
}
