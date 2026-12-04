// Per My Last — waitlist: any [data-waitlist] link opens a small form that saves the address on our server.
(function () {
  var links = document.querySelectorAll('[data-waitlist]');
  if (!links.length) return;
  var local = location.hostname === 'localhost';
  var API = (local ? 'http://localhost:8787' : 'https://permylast-api.iamnoahpm.workers.dev') + '/v1/waitlist';
  var vi = document.documentElement.lang === 'vi';
  var T = vi ? {
    title: 'Tham gia danh sách chờ', lead: 'Chúng tôi sẽ email cho bạn khi app Mac ra mắt.', label: 'Email của bạn',
    send: 'Tham gia', sending: 'Đang gửi…', done: 'Bạn đã có tên trong danh sách. Hẹn gặp ngày ra mắt!',
    bad: 'Hãy nhập một địa chỉ email hợp lệ.', busy: 'Bạn thử quá nhiều lần. Vui lòng thử lại sau.', fail: 'Chưa gửi được. Vui lòng thử lại.',
    close: 'Đóng', privacy: 'Quyền riêng tư'
  } : {
    title: 'Join the waitlist', lead: 'We’ll email you when the Mac app launches.', label: 'Your email',
    send: 'Join', sending: 'Sending…', done: 'You’re on the list. See you at launch!',
    bad: 'Enter a valid email address.', busy: 'Too many tries. Please try again later.', fail: 'That didn’t go through. Please try again.',
    close: 'Close', privacy: 'Privacy'
  };

  var dialog = document.createElement('dialog');
  dialog.className = 'waitlist';
  dialog.setAttribute('aria-labelledby', 'waitlist-title');
  dialog.innerHTML =
    '<button type="button" class="waitlist__close" aria-label="' + T.close + '">✕</button>' +
    '<h2 id="waitlist-title">' + T.title + '</h2><p>' + T.lead + '</p>' +
    '<form novalidate><label for="waitlist-email">' + T.label + '</label>' +
    '<input id="waitlist-email" name="email" type="email" autocomplete="email" required placeholder="you@company.com">' +
    '<input class="waitlist__trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
    '<button type="submit" class="btn btn--primary">' + T.send + '</button></form>' +
    '<p class="waitlist__status" role="status"></p><a class="waitlist__privacy" href="privacy.html">' + T.privacy + '</a>';
  document.body.appendChild(dialog);

  var form = dialog.querySelector('form');
  var input = form.elements.email;
  var button = form.querySelector('button');
  var status = dialog.querySelector('.waitlist__status');

  links.forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      status.textContent = '';
      form.hidden = false;
      dialog.showModal();
      input.focus();
    });
  });
  dialog.querySelector('.waitlist__close').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    input.value = input.value.trim();
    if (!input.value || !input.checkValidity()) { status.textContent = T.bad; input.focus(); return; }
    button.disabled = true;
    button.textContent = T.sending;
    status.textContent = '';
    fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: input.value, website: form.elements.website.value, lang: vi ? 'vi' : 'en' })
    }).then(function (res) {
      if (!res.ok) { status.textContent = res.status === 400 ? T.bad : res.status === 429 ? T.busy : T.fail; return; }
      form.hidden = true;
      form.reset();
      status.textContent = T.done;
      if (typeof gtag === 'function') gtag('event', 'waitlist_signup');
    }).catch(function () { status.textContent = T.fail; }).then(function () {
      button.disabled = false;
      button.textContent = T.send;
    });
  });
})();
