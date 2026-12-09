import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Portal from "@/pages/Portal";
import Dashboard, { WorkspaceAnalytics } from "@/pages/Dashboard";
import Properties from "@/pages/Properties";
import Projects from "@/pages/Projects";
import Models from "@/pages/Models";
import PropertyDetails from "@/pages/PropertyDetails";
import SceneStudio from "@/pages/SceneStudio";
import LeadCRM from "@/pages/LeadCRM";
import DealPipeline from "@/pages/DealPipeline";
import OfferManagement from "@/pages/OfferManagement";
import DocumentVault from "@/pages/DocumentVault";
import LiveOpenHouse from "@/pages/LiveOpenHouse";
import CalendarIntegration from "@/pages/CalendarIntegration";
import SubscriptionBilling from "@/pages/SubscriptionBilling";
import MarketData from "@/pages/MarketData";
import DataIntegrations from "@/pages/DataIntegrations";
import AutomatedReports from "@/pages/AutomatedReports";
import { UserProvider } from "@/context/UserContext";
import SitePage from "@/pages/SitePage";
import ViewerDirectory from "@/pages/ViewerDirectory";
import WillowbrookDemo from "@/features/digital-twin/WillowbrookDemo";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Portal} />
      <Route path="/operations" component={Dashboard} />
      <Route path="/properties" component={Properties} />
      <Route path="/properties/:id/scene" component={SceneStudio} />
      <Route path="/properties/:id" component={PropertyDetails} />
      <Route path="/projects" component={Projects} />
      <Route path="/models" component={Models} />
      <Route path="/leads" component={LeadCRM} />
      <Route path="/deals" component={DealPipeline} />
      <Route path="/offers" component={OfferManagement} />
      <Route path="/documents" component={DocumentVault} />
      <Route path="/open-houses" component={LiveOpenHouse} />
      <Route path="/calendar" component={CalendarIntegration} />
      <Route path="/subscription" component={SubscriptionBilling} />
      <Route path="/market-data" component={MarketData} />
      <Route path="/data-integrations" component={DataIntegrations} />
      <Route path="/analytics" component={WorkspaceAnalytics} />
      <Route path="/reports" component={AutomatedReports} />
      <Route path="/viewer" component={ViewerDirectory} />
      <Route path="/demos/willowbrook" component={WillowbrookDemo} />
      <Route path="/:page" component={SitePage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </UserProvider>
    </QueryClientProvider>
  );
}

export default App;
