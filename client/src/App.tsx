import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Home from "@/pages/home";
import NotFound from "@/pages/not-found";
import About from "@/pages/about";
import { AnimatedBackgroundWithParticles as AnimatedBackground } from "./components/animated-background";
import ThemeToggle from './components/theme-toggle';

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
  <Route path="/about" component={About} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AnimatedBackground />
  <ThemeToggle />
        <div className="pointer-events-none fixed inset-0 z-40">
          <Toaster />
        </div>
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
