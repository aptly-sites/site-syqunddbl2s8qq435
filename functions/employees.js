// Pruitt Team employee page (hand-written, safe to edit).
// Uses the same password as Agent Forms (AGENT_FORMS_PASSWORD).
// To add a link, add a line to LINKS:
//   { label: 'Name', description: 'What it is for', url: 'https://...' },
const LINKS = [
  { label: 'Owner Management Agreement Document', url: 'https://form.jotform.com/252536689893073' },
  { label: 'Interested PM', url: 'https://portal.getaptly.com/form/64vYJMDAsopwcMj9k/new/iAfYwp3jrxRjJozjn' },
  { label: 'Kelly Active Agent Form', url: 'https://portal.getaptly.com/form/YDKD6su9LSJEsqFs2/new/iAfYwp3jrxRjJozjn' },
];

const COOKIE = 'pt_employee';
const HOURS = 8;
const encoder = new TextEncoder();

const escape = value => String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

async function sign(env, expires) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.AGENT_FORMS_SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  // The password is part of the signature, so a password change signs everyone out.
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(`employee:${expires}:${env.AGENT_FORMS_PASSWORD}`));
  return [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function same(a, b) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

async function signedIn(request, env) {
  const match = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([0-9a-f]+)`));
  return Boolean(match) && Number(match[1]) > Date.now() && same(match[2], await sign(env, match[1]));
}

function cookie(request, value, maxAge) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${value}; HttpOnly; SameSite=Lax; Path=/employees; Max-Age=${maxAge}${secure}`;
}

function page(title, intro, content, status = 200) {
  return new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${title} | The Pruitt Team</title>
  <link rel="icon" href="/favicon.png" type="image/png">
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #faf9f6; color: #193b51; font: 1rem/1.6 Arial, sans-serif; }
    header { background: #0f2a44; }
    .wrap { width: min(100% - 2rem, 48rem); margin-inline: auto; }
    header .wrap { padding-block: 1rem; }
    header img { display: block; width: 11rem; height: auto; filter: brightness(0) invert(1); }
    .intro { background: #eee5d9; padding-block: clamp(2rem, 6vw, 4rem); }
    h1 { margin: 0 0 .75rem; font: normal clamp(2rem, 5vw, 3.25rem)/1.15 Georgia, serif; }
    p { margin: 0; }
    .content { padding-block: 2rem 3rem; }
    .card { background: white; border: 1px solid #0f2a4420; border-radius: 1rem; padding: 1.5rem; }
    label { display: block; font-weight: bold; margin-bottom: .4rem; }
    input { width: 100%; padding: .75rem; border: 1px solid #0f2a4460; border-radius: .5rem; font: inherit; }
    button { margin-top: 1rem; padding: .75rem 1.25rem; border: 0; border-radius: 2rem; background: #0f2a44; color: white; font: bold 1rem Arial, sans-serif; cursor: pointer; }
    .error { color: #a12020; margin-top: 1rem; }
    ul { list-style: none; margin: 0 0 1.5rem; padding: 0; display: grid; gap: .75rem; }
    li a { display: block; background: white; border: 1px solid #0f2a4420; border-radius: 1rem; padding: 1rem 1.25rem; color: inherit; text-decoration: none; }
    li a:hover, li a:focus-visible { border-color: #0f2a44; }
    li span { display: block; font-size: .9rem; }
  </style>
</head>
<body>
  <header><div class="wrap"><a href="/"><img src="/brand/pruitt-team.png" alt="The Pruitt Team home" width="3300" height="825"></a></div></header>
  <main>
    <div class="intro"><div class="wrap"><h1>${title}</h1><p>${intro}</p></div></div>
    <div class="wrap content">${content}</div>
  </main>
</body>
</html>`, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Frame-Options': 'SAMEORIGIN',
    },
  });
}

function loginPage(error = '', status = 200) {
  return page('Pruitt Team Employee Login', 'Enter the password to open employee resources.', `
    <form class="card" method="post" action="/employees">
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required>
      <button type="submit">Log in</button>
      ${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}
    </form>`, status);
}

function resourcesPage() {
  const links = LINKS.length
    ? `<ul>${LINKS.map(link => `<li><a href="${escape(link.url)}" target="_blank" rel="noopener noreferrer"><strong>${escape(link.label)}</strong><span>${escape(link.description || '')}</span></a></li>`).join('')}</ul>`
    : '<p class="card">Employee links will be added here soon.</p>';
  return page('Employee Resources', 'Links and tools for Pruitt Team employees.', `${links}
    <form method="post" action="/employees"><input type="hidden" name="action" value="logout"><button type="submit">Log out</button></form>`);
}

export async function onRequest({ request, env }) {
  if (!env.AGENT_FORMS_PASSWORD || !env.AGENT_FORMS_SESSION_SECRET) {
    return loginPage('Employee access is not set up yet.', 503);
  }
  if (request.method === 'GET' || request.method === 'HEAD') {
    return await signedIn(request, env) ? resourcesPage() : loginPage();
  }
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return loginPage('Please log in from this page.', 403);
  }

  const form = await request.formData();
  if (form.get('action') === 'logout') {
    return new Response(null, { status: 303, headers: { Location: '/employees', 'Set-Cookie': cookie(request, '', 0) } });
  }
  const [given, expected] = await Promise.all([String(form.get('password') || ''), env.AGENT_FORMS_PASSWORD]
    .map(async text => String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text))))));
  if (!same(given, expected)) return loginPage('That password was not accepted.', 401);

  const expires = Date.now() + HOURS * 3600 * 1000;
  const value = `${expires}.${await sign(env, expires)}`;
  return new Response(null, { status: 303, headers: { Location: '/employees', 'Set-Cookie': cookie(request, value, HOURS * 3600) } });
}
