import { StrictMode } from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { ssrHead, type ResolvedSEO } from './hooks/useSEO';

/** Bir sayfayı (lazy bileşenler dahil) tam HTML'e çevirir. scripts/prerender.mjs kullanır. */
export async function render(url: string): Promise<{ html: string; head: ResolvedSEO | null }> {
  ssrHead.current = null;

  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );

  const chunks: Buffer[] = [];
  for await (const chunk of prelude) chunks.push(Buffer.from(chunk));

  return { html: Buffer.concat(chunks).toString('utf8'), head: ssrHead.current };
}
