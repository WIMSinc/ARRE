import { Switch, Route } from "wouter";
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

import SitePage from "@/pages/SitePage";
import ViewerDirectory from "@/pages/ViewerDirectory";
import WillowbrookDemo from "@/features/digital-twin/WillowbrookDemo";
import Scenarios from "@/features/scenarios/Scenarios";

export default function WorkspaceRoutes() {
  return (
    <Switch>
      <Route path="/scenarios" component={Scenarios} />
      <Route path="/portfolio" component={Portal} />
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
