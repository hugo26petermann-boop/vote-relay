// Secrets Cloudflare : EULER_API_KEY, GAME_CODE (lettres et chiffres), TIKTOK_USER
export default {
  async fetch(request, env) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Relais en ligne');
    const protocols = (request.headers.get('Sec-WebSocket-Protocol') || '').split(',').map(s => s.trim());
    if (!env.GAME_CODE || protocols[1] !== env.GAME_CODE) return new Response('Refusé', { status: 401 });

    const url = 'https://ws.eulerstream.com?uniqueId=' + encodeURIComponent(env.TIKTOK_USER) +
      '&apiKey=' + encodeURIComponent(env.EULER_API_KEY);
    const upstream = (await fetch(url, { headers: { Upgrade: 'websocket' } })).webSocket;
    if (!upstream) return new Response('EulerStream indisponible', { status: 502 });

    const [client, server] = Object.values(new WebSocketPair());
    upstream.accept();
    server.accept();
    const close = ws => { try { ws.close(1000); } catch {} };
    upstream.addEventListener('message', e => { try { server.send(e.data); } catch { close(upstream); } });
    upstream.addEventListener('close', () => close(server));
    server.addEventListener('close', () => close(upstream));

    return new Response(null, { status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': 'vote' } });
  }
};
