import { pageMetadata } from '@/lib/seo';
import ManualStudio from './Studio';
import GraphStudio from './graph/Studio';
import './workspace.css';

export const metadata = pageMetadata(
  '/tools/weavecore',
  'WeaveCore | Saree screenshot to editable graph',
  'Find a butta or border in a saree photo, edit the graph, build a panel and export an indexed BMP or numbered print sheet.',
);

export default async function WeaveCoreTrial({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const manual = (await searchParams).mode === 'manual';
  return (
    <>
      <section className="wc-intro">
        <div>
          <h1>Try WeaveCore</h1>
          <p>
            {manual
              ? 'Pin a crop, mask an obstruction or combine existing panel projects.'
              : 'Find a repeat, edit the graph and build a saree panel. Your image stays in this browser.'}
          </p>
        </div>
        <nav aria-label="WeaveCore workspace">
          <a href="/tools/weavecore" aria-current={!manual ? 'page' : undefined}>
            Screenshot to graph
          </a>
          <a href="/tools/weavecore?mode=manual" aria-current={manual ? 'page' : undefined}>
            Manual studio
          </a>
        </nav>
      </section>
      {manual ? (
        <div className="wc-manual">
          <ManualStudio />
        </div>
      ) : (
        <div className="wc-graph">
          <GraphStudio />
        </div>
      )}
    </>
  );
}
