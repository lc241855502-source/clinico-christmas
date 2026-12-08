/* Streamlit Component v1 RPC: requests are serialized, results remain server-authoritative. */
(() => {
  const parent = window.parent;
  const queue = [];
  let active = null;
  let ready = false;
  const send = (type, extra = {}) => parent.postMessage({isStreamlitMessage: true, type, ...extra}, '*');
  function fit() {
    let height = 720;
    try { height = parent.innerHeight - 4; } catch { height = screen.availHeight * .8; }
    send('streamlit:setFrameHeight', {height: Math.max(240, Math.floor(height))});
  }
  function next() {
    if (!ready || active || !queue.length) return;
    active = queue.shift();
    active.timer = setTimeout(() => {
      const request = active;
      active = null;
      const error = new Error('连接超时，请恢复本次结果；不要另开一笔抽取。');
      error.status = 503;
      request.reject(error);
      next();
    }, 45000);
    send('streamlit:setComponentValue', {value: {rpc_id: active.id, action: active.action, data: active.data}});
  }
  window.clinicoRPC = (action, data) => new Promise((resolve, reject) => {
    queue.push({id: crypto.randomUUID(), action, data, resolve, reject});
    next();
  });
  window.addEventListener('message', event => {
    if (event.source !== parent || event.data?.type !== 'streamlit:render') return;
    ready = true;
    const response = event.data.args?.response;
    if (active && response?.id === active.id) {
      clearTimeout(active.timer);
      const request = active;
      active = null;
      if (response.status >= 400) {
        const error = new Error(response.data?.error || '操作失败，请重试');
        error.status = response.status;
        request.reject(error);
      } else request.resolve(response.data);
    }
    fit();
    next();
  });
  window.addEventListener('resize', fit);
  try { parent.addEventListener('resize', fit); } catch {}
  send('streamlit:componentReady', {apiVersion: 1});
  fit();
})();
