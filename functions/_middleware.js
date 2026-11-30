// Aptly's Website Manager can supply a custom tag through GOOGLE_ANALYTICS_SNIPPET.
const productionGoogleTag = `<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-LC3Q434BNC"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', 'G-LC3Q434BNC');
</script>`;

class HeadInjector {
  constructor(snippet) {
    this.snippet = snippet;
  }
  element(element) {
    element.append(this.snippet, { html: true });
  }
}

export async function onRequest({ next, env, request }) {
  const response = await next();
  const hostname = new URL(request.url).hostname;
  const isProduction = hostname === 'www.thepruittteam.com' || hostname === 'thepruittteam.com';
  const snippet = env.GOOGLE_ANALYTICS_SNIPPET || (isProduction ? productionGoogleTag : '');
  if (!snippet || !response.headers.get('content-type')?.includes('text/html')) {
    return response;
  }
  return new HTMLRewriter().on('head', new HeadInjector(snippet)).transform(response);
}
