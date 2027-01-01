// 官網「合作廠商招募」投遞名片表單（2026-12-31）。
// 原始檔在列印網站 supplier-wanted-form.js，發布時複製成官網 vendor-form.js（直接改官網這份下次發布會被蓋掉）。
// 送到 https://form.jianchangauto.com/vendor（website-rfq）→ 列印網站存起來、LINE 通知，廠長確認後才寫進 Ragic 廠商。
(function () {
  var API = 'https://form.jianchangauto.com/vendor';
  var MAIL = 'info@jianchangauto.com'; // 2027-01-01 廠長改：廠商頁用 info@
  var root = document.getElementById('vendor-root');
  if (!root) return;
  var offers = [];
  try { offers = JSON.parse(root.getAttribute('data-offers') || '[]'); } catch (e) {}
  var started = Date.now();
  // [欄位, 名稱, 必填, 類型, 整行]
  var F = [
    ['company', '公司名稱', 1], ['contact', '聯絡人', 1], ['email', 'E-mail', 1, 'email'], ['phone', '公司電話', 0, 'tel'],
    ['mobile', '手機', 0, 'tel'], ['line', 'LINE ID', 0], ['fax', '傳真', 0, 'tel'], ['taxId', '統一編號', 0],
    ['address', '地址', 0, 'text', 1], ['website', '公司網站', 0, 'url', 1]
  ];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lab = 'display:block;font-size:14px;font-weight:600;margin-bottom:6px;color:#1e293b';
  var html = '<form class="rfq-form" id="vForm" novalidate>';
  F.forEach(function (x) {
    html += '<div' + (x[4] ? ' class="full"' : '') + '><label style="' + lab + '">' + esc(x[1]) + (x[2] ? ' <span style="color:#dc2626">*</span>' : '') + '</label>' +
      '<input name="' + x[0] + '" type="' + (x[3] || 'text') + '" autocomplete="' + ({ company: 'organization', contact: 'name', email: 'email', phone: 'tel', mobile: 'tel', address: 'street-address', website: 'url' }[x[0]] || 'off') + '" /></div>';
  });
  if (offers.length) {
    html += '<div class="full"><label style="' + lab + '">可以提供的項目（可複選）</label><div class="sw-offers">' +
      offers.map(function (o) { return '<label><input type="checkbox" name="offer" value="' + esc(o) + '" />' + esc(o) + '</label>'; }).join('') + '</div></div>';
  }
  html += '<div class="full"><label style="' + lab + '">說明</label><textarea name="note" placeholder="例如：能做的處理種類、材質、設備、交期、服務地區…"></textarea></div>';
  html += '<div class="full"><label style="' + lab + '">名片照片／型錄</label><input type="file" name="files" multiple accept=".jpg,.jpeg,.png,.webp,.heic,.pdf" />' +
    '<div style="font-size:13px;color:#64748b;margin-top:6px">圖片或 PDF，最多 5 個檔案、合計 10MB</div></div>';
  // 隱藏欄位：真人看不到，機器人會填
  html += '<div style="position:absolute;left:-9999px" aria-hidden="true"><input name="hp_url" tabindex="-1" autocomplete="off" /></div>';
  html += '<div class="full"><button type="submit" class="btn" id="vBtn" style="border:none;cursor:pointer;font-size:16px;padding:14px 32px">送出名片</button>' +
    '<div id="vMsg" style="margin-top:12px;font-size:15px"></div></div></form>';
  root.innerHTML = html;

  var form = document.getElementById('vForm'), btn = document.getElementById('vBtn'), msg = document.getElementById('vMsg');
  var show = function (t, ok) { msg.style.color = ok ? '#15803d' : '#dc2626'; msg.innerHTML = t; };
  // 手機拍的名片照片很大：先縮成長邊 1600 的 JPEG 再送（PDF、HEIC 照原檔）
  var readFile = function (file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onerror = function () { rej(new Error('read')); };
      r.onload = function () {
        var url = String(r.result);
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return res({ name: file.name, data: url.split(',')[1] || '' });
        var img = new Image();
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          res({ name: file.name.replace(/\.[^.]+$/, '') + '.jpg', data: c.toDataURL('image/jpeg', 0.85).split(',')[1] });
        };
        img.onerror = function () { res({ name: file.name, data: url.split(',')[1] || '' }); };
        img.src = url;
      };
      r.readAsDataURL(file);
    });
  };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = { elapsed: Date.now() - started, hp_url: form.hp_url.value, note: form.note.value.trim(), offer: [] };
    for (var i = 0; i < F.length; i++) {
      var x = F[i], v = (form[x[0]].value || '').trim();
      if (x[2] && !v) { show('請填「' + x[1] + '」'); form[x[0]].focus(); return; }
      data[x[0]] = v;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { show('E-mail 格式不對'); form.email.focus(); return; }
    Array.prototype.forEach.call(form.querySelectorAll('input[name=offer]:checked'), function (c) { data.offer.push(c.value); });
    var files = Array.prototype.slice.call(form.files.files || []);
    if (files.length > 5) { show('最多 5 個檔案'); return; }
    btn.disabled = true; btn.textContent = '送出中…'; show('', true);
    Promise.all(files.map(readFile)).then(function (list) {
      var total = list.reduce(function (a, f) { return a + f.data.length * 0.75; }, 0);
      if (total > 10 * 1024 * 1024) throw new Error('檔案合計超過 10MB，請少選幾個，或直接寄信到 ' + MAIL);
      data.files = list;
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw new Error(j.error || 'error');
      form.reset();
      form.style.display = 'none';
      root.insertAdjacentHTML('beforeend', '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:24px;font-size:16px;line-height:1.7"><b>✅ 已收到您的資料，謝謝！</b><br>有需要時我們會跟您聯絡。</div>');
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = '送出名片';
      var m = err && err.message && err.message !== 'Failed to fetch' && err.message !== 'Load failed' ? err.message : '連線失敗，請再試一次，或直接寄信到 ' + MAIL;
      show(esc(m));
    });
  });
})();
