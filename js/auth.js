// ========== 密码认证模块 ==========

const LOGIN_KEY = 'couple_space_logged_in';

function checkLogin() {
  return localStorage.getItem(LOGIN_KEY) === 'true';
}

function showLogin() {
  document.getElementById('loginPage').classList.add('active');
  document.getElementById('mainPage').classList.remove('active');
  document.getElementById('passwordInput').value = '';
  document.getElementById('loginError').textContent = '';
}

function showMain() {
  document.getElementById('loginPage').classList.remove('active');
  document.getElementById('mainPage').classList.add('active');
  localStorage.setItem(LOGIN_KEY, 'true');
}

document.getElementById('loginForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const input = document.getElementById('passwordInput').value.trim();
  if (input === SITE_PASSWORD) {
    showMain();
  } else {
    document.getElementById('loginError').textContent = '密码错误，请重试';
  }
});

document.getElementById('logoutBtn').addEventListener('click', function() {
  localStorage.removeItem(LOGIN_KEY);
  showLogin();
});
