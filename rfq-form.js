// 官網詢價表單（2026-12-31）：取代原本嵌入的 Ragic 表單，送出後寄信到公司信箱。
// 中英文共用：<div id="rfq-root" data-lang="zh|en"></div> + 這個檔案。後端：https://form.jianchangauto.com/rfq
(function () {
  var API = 'https://form.jianchangauto.com/rfq';
  var root = document.getElementById('rfq-root');
  if (!root) return;
  var en = root.getAttribute('data-lang') === 'en';
  var T = function (zh, e) { return en ? e : zh; };
  var started = Date.now();
  // [欄位, 中文, 英文, 必填, 類型, 選項(中|英)]
  var F = [
    ['company', '公司名稱', 'Company', 1],
    ['contact', '聯絡人姓名', 'Contact Name', 1],
    ['email', 'E-mail', 'E-mail', 1, 'email'],
    ['phone', '公司電話', 'Phone', 0, 'tel'],
    ['mobile', '聯絡人手機', 'Mobile', 0, 'tel'],
    ['fax', '傳真號碼', 'Fax', 0, 'tel'],
    ['address', '地址', 'Address', 0, 'text', null, 1],
    ['kind', '需求類型', 'Request Type', 0, 'select', [['量產報價', 'Production quote'], ['打樣', 'Prototype / sample'], ['開發中、先評估', 'Feasibility check'], ['其他', 'Other']]],
    ['product', '產品名稱', 'Part Name', 1],
    ['material', '材質', 'Material', 0, 'text'],
    ['od', '產品最大外徑（mm）', 'Max. Diameter (mm)', 0],
    ['length', '產品長度（mm）', 'Length (mm)', 0],
    ['tolerance', '公差', 'Tolerance', 0],
    ['qty', '需求數量', 'Quantity', 0],
    ['yearly', '年需求量', 'Annual Volume', 0],
    ['surface', '表面處理', 'Surface Treatment', 0],
    ['sample', '是否需要打樣', 'Sample Needed?', 0, 'select', [['需要', 'Yes'], ['不需要', 'No'], ['不確定', 'Not sure']]],
    ['due', '希望交期', 'Desired Lead Time', 0],
    ['note', '備註', 'Notes', 0, 'textarea', null, 1]
  ];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var lab = 'display:block;font-size:14px;font-weight:600;margin-bottom:6px;color:#1e293b';
  var html = '<form class="rfq-form" id="rfqForm" novalidate>';
  F.forEach(function (x) {
    var name = x[0], label = en ? x[2] : x[1], req = x[3], type = x[4] || 'text', opts = x[5], full = x[6] || type === 'textarea';
    var ctl;
    if (type === 'select') ctl = '<select name="' + name + '"><option value="">' + T('請選擇', 'Select') + '</option>' + opts.map(function (o) { var v = en ? o[1] : o[0]; return '<option>' + esc(v) + '</option>'; }).join('') + '</select>';
    else if (type === 'textarea') ctl = '<textarea name="' + name + '" placeholder="' + T('其他要求，例如熱處理、包裝、認證文件…', 'Other requirements, e.g. heat treatment, packaging, documents…') + '"></textarea>';
    else ctl = '<input name="' + name + '" type="' + type + '"' + (req ? ' required' : '') + ' autocomplete="' + ({ company: 'organization', contact: 'name', email: 'email', phone: 'tel', mobile: 'tel', address: 'street-address' }[name] || 'off') + '" />';
    html += '<div' + (full ? ' class="full"' : '') + '><label style="' + lab + '">' + esc(label) + (req ? ' <span style="color:#dc2626">*</span>' : '') + '</label>' + ctl + '</div>';
  });
  html += '<div class="full"><label style="' + lab + '">' + T('上傳產品圖面／圖片', 'Drawings / Photos') + '</label><input type="file" name="files" multiple accept=".pdf,.step,.stp,.igs,.iges,.dwg,.dxf,.jpg,.jpeg,.png,.heic,.webp,.tif,.tiff,.xls,.xlsx,.doc,.docx,.zip,.x_t,.sldprt" />' +
    '<div style="font-size:13px;color:#64748b;margin-top:6px">' + T('PDF、STEP、DWG、DXF、圖片等，最多 10 個檔案、合計 15MB', 'PDF, STEP, DWG, DXF, images, etc. Up to 10 files, 15MB total') + '</div></div>';
  // 隱藏欄位：真人看不到，機器人會填
  html += '<div style="position:absolute;left:-9999px" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off" /></div>';
  html += '<div class="full"><button type="submit" class="btn" id="rfqBtn" style="border:none;cursor:pointer;font-size:16px;padding:14px 32px">' + T('送出詢價', 'Submit RFQ') + '</button>' +
    '<div id="rfqMsg" style="margin-top:12px;font-size:15px"></div></div></form>';
  root.innerHTML = html;

  var form = document.getElementById('rfqForm'), btn = document.getElementById('rfqBtn'), msg = document.getElementById('rfqMsg');
  var show = function (t, ok) { msg.style.color = ok ? '#15803d' : '#dc2626'; msg.innerHTML = t; };
  var readFile = function (file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res({ name: file.name, data: String(r.result).split(',')[1] || '' }); };
      r.onerror = function () { rej(new Error('read')); };
      r.readAsDataURL(file);
    });
  };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = { lang: en ? 'en' : 'zh', elapsed: Date.now() - started, website: form.website.value };
    for (var i = 0; i < F.length; i++) {
      var x = F[i], v = (form[x[0]].value || '').trim();
      if (x[3] && !v) { show(T('請填「' + x[1] + '」', 'Please fill in: ' + x[2])); form[x[0]].focus(); return; }
      data[x[0]] = v;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { show(T('E-mail 格式不對', 'Please enter a valid e-mail')); form.email.focus(); return; }
    var files = Array.prototype.slice.call(form.files.files || []);
    if (files.length > 10) { show(T('最多 10 個檔案', 'Up to 10 files')); return; }
    var total = files.reduce(function (a, f) { return a + f.size; }, 0);
    if (total > 15 * 1024 * 1024) { show(T('檔案合計超過 15MB，請改寄信到 jianchangauto@jianchangauto.com', 'Files exceed 15MB. Please email them to jianchangauto@jianchangauto.com')); return; }
    btn.disabled = true; btn.textContent = T('送出中…', 'Sending…'); show('', true);
    Promise.all(files.map(readFile)).then(function (list) {
      data.files = list;
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw new Error(j.error || 'error');
      form.reset();
      form.style.display = 'none';
      root.insertAdjacentHTML('beforeend', '<div style="background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:24px;font-size:16px;line-height:1.7"><b>' + T('✅ 已收到您的詢價，謝謝！', '✅ Thank you! Your RFQ has been received.') + '</b><br>' + T('我們會盡快以 E-mail 或電話回覆您。', 'We will get back to you by e-mail or phone as soon as possible.') + '</div>');
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = T('送出詢價', 'Submit RFQ');
      var m = err && err.message && err.message !== 'Failed to fetch' && err.message !== 'Load failed' ? err.message : T('連線失敗，請再試一次，或直接寄信到 jianchangauto@jianchangauto.com', 'Connection failed. Please try again or email jianchangauto@jianchangauto.com');
      show(esc(m));
    });
  });
})();
