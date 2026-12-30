import { lazy, Suspense, useEffect } from 'react';
import { CommandBar } from '../components/CommandBar';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { SettingsDrawer } from '../components/SettingsDrawer';
import { ToastStack } from '../components/ToastStack';
import { LandingView } from '../features/landing';
import { AuthView } from '../features/auth';
import { useStudioStore } from '../store/useStudioStore';

// Lazy-loaded heavy feature slices so Landing & Auth paint immediately
const AccountView = lazy(() =>
  import('../features/account').then((m) => ({ default: m.AccountView }))
);
const WorkbenchView = lazy(() =>
  import('../features/workbench').then((m) => ({ default: m.WorkbenchView }))
);
const FlowchartLab = lazy(() =>
  import('../features/flowchart').then((m) => ({ default: m.FlowchartLab }))
);
const VisualizersView = lazy(() =>
  import('../features/visualizers').then((m) => ({ default: m.VisualizersView }))
);
const CurriculumView = lazy(() =>
  import('../features/curriculum').then((m) => ({ default: m.CurriculumView }))
);
const ProjectsView = lazy(() =>
  import('../features/projects').then((m) => ({ default: m.ProjectsView }))
);
const AssessmentsView = lazy(() =>
  import('../features/assessments').then((m) => ({ default: m.AssessmentsView }))
);
const MasteryView = lazy(() =>
  import('../features/mastery').then((m) => ({ default: m.MasteryView }))
);

function RouteFallback() {
  return (
    <div style={{ padding: 36 }} className="small muted">
      Loading workspace module…
    </div>
  );
}

export default function App() {
  const route = useStudioStore((s) => s.route);
  const theme = useStudioStore((s) => s.theme);
  const fontMode = useStudioStore((s) => s.fontMode);
  const codeSize = useStudioStore((s) => s.codeSize);
  const hydrateFromBackend = useStudioStore((s) => s.hydrateFromBackend);

  useEffect(() => {
    hydrateFromBackend();
  }, [hydrateFromBackend]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.fontMode = fontMode;
  }, [fontMode]);

  useEffect(() => {
    document.documentElement.style.setProperty('--code-size', `${codeSize}px`);
  }, [codeSize]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <CommandBar />

      <main id="main-content" className="main-viewport">
        <ErrorBoundary>
          <Suspense fallback={<RouteFallback />}>
            {route === 'overview' && <LandingView />}
            {route === 'auth' && <AuthView />}
            {route === 'account' && <AccountView />}
            {route === 'workbench' && <WorkbenchView />}
            {route === 'flowchart' && <FlowchartLab />}
            {route === 'visualizers' && <VisualizersView />}
            {route === 'curriculum' && <CurriculumView />}
            {route === 'projects' && <ProjectsView />}
            {route === 'assessments' && <AssessmentsView />}
            {route === 'mastery' && <MasteryView />}
          </Suspense>
        </ErrorBoundary>
      </main>

      <SettingsDrawer />
      <ToastStack />
    </div>
  );
}
