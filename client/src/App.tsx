import SiteReview from "./features/site-review/SiteReview";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UserProvider } from "@/context/UserContext";
import { lazy, Suspense } from "react";

const WorkspaceRoutes = lazy(() => import("./WorkspaceRoutes"));

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <TooltipProvider>
          <Toaster />
          <Switch>
            <Route path="/" component={SiteReview} />
            <Route>
              <Suspense
                fallback={
                  <p role="status" className="p-8">
                    Loading workspace…
                  </p>
                }
              >
                <WorkspaceRoutes />
              </Suspense>
            </Route>
          </Switch>
        </TooltipProvider>
      </UserProvider>
    </QueryClientProvider>
  );
}

export default App;
