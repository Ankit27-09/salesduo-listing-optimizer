import AsinForm from './components/AsinForm.tsx';
import ExampleResult from './components/ExampleResult.tsx';
import Hero from './components/Hero.tsx';
import OptimizingView from './components/OptimizingView.tsx';
import ResultsView from './components/ResultsView.tsx';
import StatusPanel from './components/StatusPanel.tsx';
import { useOptimizationRuns } from './hooks/useOptimizationRuns.ts';
import { useServerStatus, type ServerStatus } from './hooks/useServerStatus.ts';

const SERVER_STATUS_LABELS: Record<ServerStatus, string> = {
  connecting: 'Connecting to server',
  online: 'Server online',
  offline: 'Server offline',
};

export default function App() {
  const serverStatus = useServerStatus();
  const { state, load } = useOptimizationRuns();

  const isIdle = state.status === 'idle';

  const optimize = (asin: string) => load('optimize', asin);
  const viewHistory = (asin: string) => load('history', asin);

  function renderContent() {
    if (state.status === 'idle') return <ExampleResult />;

    const { action, asin } = state;

    if (state.status === 'loading') {
      return action === 'optimize' ? (
        <OptimizingView asin={asin} />
      ) : (
        <StatusPanel tone="loading" title={`Loading history for ${asin}`}>
          Reading saved runs.
        </StatusPanel>
      );
    }
    if (state.status === 'error') {
      return (
        <StatusPanel
          tone="problem"
          title={action === 'optimize' ? `Could not optimize ${asin}` : `Could not load history for ${asin}`}
          action={{ label: 'Try again', onClick: () => load(action, asin) }}
        >
          {state.message}
        </StatusPanel>
      );
    }

    const { runs } = state;
    const [latestRun] = runs;
    if (!latestRun) {
      return (
        <StatusPanel
          title={`No runs for ${asin} yet`}
          action={{ label: 'Optimize this listing', onClick: () => optimize(asin) }}
        >
          This ASIN has not been optimized before. Its history starts with the first run.
        </StatusPanel>
      );
    }
    return (
      <ResultsView
        key={latestRun.id}
        asin={asin}
        runs={runs}
        latestRun={latestRun}
        justOptimized={action === 'optimize'}
      />
    );
  }

  return (
    <>
      <header className="app-header">
        <h1>
          <a href="/" title="Go to the home page">
            <img src="/favicon.svg" alt="" width="36" height="36" />
            Listing Optimizer
          </a>
        </h1>
        <p className={`server-status server-status--${serverStatus}`}>{SERVER_STATUS_LABELS[serverStatus]}</p>
      </header>
      <main className={isIdle ? 'landing' : undefined}>
        {isIdle && <Hero />}
        <AsinForm isLoading={state.status === 'loading'} onOptimize={optimize} onViewHistory={viewHistory} />
        {renderContent()}
      </main>
    </>
  );
}
