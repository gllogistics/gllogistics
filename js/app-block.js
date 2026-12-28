// Блок «Приложение» на главной странице.
// Пока ссылок на магазины нет, блок скрыт. Вписали ссылку — появились блок и значок этого магазина.
var GL_APP = window.GL_APP || {
  name: 'GL WAY',      // название приложения, меняется только здесь
  appStore: '',        // https://apps.apple.com/app/id…
  googlePlay: ''       // https://play.google.com/store/apps/details?id=…
};
(function () {
  var box = document.getElementById('app');
  if (!box || !(GL_APP.appStore || GL_APP.googlePlay)) return;
  box.querySelectorAll('[data-app-name]').forEach(function (el) { el.textContent = GL_APP.name; });
  [['appStore', '.app-badge-ios'], ['googlePlay', '.app-badge-gp']].forEach(function (s) {
    var on = !!GL_APP[s[0]];
    box.querySelectorAll(s[1]).forEach(function (a) { a.hidden = !on; if (on) a.href = GL_APP[s[0]]; });
    box.querySelectorAll('[data-credit="' + s[0] + '"]').forEach(function (el) { el.hidden = !on; });
  });
  document.querySelectorAll('[data-app-link]').forEach(function (a) { a.hidden = false; });
  box.hidden = false;
  if (location.hash === '#app') box.scrollIntoView();
})();
