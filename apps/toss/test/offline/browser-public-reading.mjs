// Install after the offline development harness has installed its own fetch.
// Only explicitly registered POST paths reach their local test calculators.
export async function connectPublicReading(page, handlers) {
  const paths = Object.keys(handlers);
  const binding = '__readTossPublicFixture' + paths[0].replaceAll('/', '_');
  await page.exposeFunction(binding, (path, body) => handlers[path](body));
  await page.evaluate(({ paths, binding }) => {
    const offlineFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      const path = url.pathname.slice('/api/toss'.length);
      if (url.origin === 'https://code-destiny.com' && url.pathname.startsWith('/api/toss/') && paths.includes(path) && request.method === 'POST') {
        const { status, body } = await window[binding](path, await request.json());
        return Response.json(body, { status });
      }
      return offlineFetch(input, init);
    };
  }, { paths, binding });
}
