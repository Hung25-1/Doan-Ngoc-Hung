// Phần dùng chung: đăng ký service worker (chạy ngoại tuyến), nút "Cài app", và hàm tải dữ liệu nguồn.
(() => {
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  // Tải một tệp dữ liệu từ nguồn. cached = true khi không có mạng và service worker trả bản đã lưu.
  window.loadSource = async url => {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return { text: await r.text(), cached: r.headers.get('x-sw-cache') === '1' };
  };
  window.hhmm = t => String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');

  const btn = document.getElementById('install');
  if (!btn) return;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferred = null;

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; btn.hidden = false; });
  addEventListener('appinstalled', () => { deferred = null; btn.hidden = true; });
  if (ios && !standalone) btn.hidden = false;

  function toast(msg) {
    document.querySelector('.toast')?.remove();
    const t = document.createElement('div'), p = document.createElement('p'), b = document.createElement('button');
    t.className = 'toast'; t.setAttribute('role', 'status');
    p.textContent = msg; b.textContent = 'Đóng'; b.addEventListener('click', () => t.remove());
    t.append(p, b); document.body.append(t);
  }

  btn.addEventListener('click', async () => {
    if (deferred) {
      deferred.prompt();
      try { await deferred.userChoice; } catch (e) {}
      deferred = null; btn.hidden = true;
      return;
    }
    toast(ios
      ? 'Trên iPhone/iPad: mở trang này bằng Safari, bấm nút Chia sẻ (hình vuông có mũi tên lên), rồi chọn "Thêm vào MH chính".'
      : 'Mở menu ⋮ của trình duyệt rồi chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".');
  });
})();
