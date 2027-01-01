// Timer: chiede a GitHub di avviare un lavoro. Non elabora nulla.

export async function avvia(env, fetchFn = fetch) {
  const url = `https://api.github.com/repos/${env.REPO}/actions/workflows/${env.WORKFLOW}/dispatches`;
  const res = await fetchFn(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'social-connect-timer'
    },
    body: JSON.stringify({ ref: 'main' })
  });
  if (!res.ok) throw new Error(`GitHub ha risposto ${res.status}: lavoro non avviato`);
}

export default {
  async scheduled(_evento, env, ctx) {
    ctx.waitUntil(avvia(env));
  }
};
