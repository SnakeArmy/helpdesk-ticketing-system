/**
 * Auth page logic — handles login and register forms.
 */

// Redirect if already logged in
(function () {
    const token = getToken();
    if (token) {
        const role = getUserRole();
        window.location.href = role === 'admin' ? '/admin' : '/dashboard';
    }
})();

function switchTab(tab) {
    const loginTab = document.getElementById('tab-login');
    const registerTab = document.getElementById('tab-register');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');

    if (tab === 'login') {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.classList.remove('hidden');
        registerForm.classList.add('hidden');
    } else {
        registerTab.classList.add('active');
        loginTab.classList.remove('active');
        registerForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Signing in...';

    try {
        const data = await apiFetch('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        setToken(data.access_token);
        localStorage.setItem('helpdesk_role', data.role);
        localStorage.setItem('helpdesk_user_id', data.user_id);
        localStorage.setItem('helpdesk_user_name', data.full_name);

        showToast('Welcome back!', 'success');

        setTimeout(() => {
            window.location.href = data.role === 'admin' ? '/admin' : '/dashboard';
        }, 500);
    } catch (err) {
        showToast(err.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Sign In';
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const btn = document.getElementById('register-btn');
    const full_name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Creating account...';

    try {
        await apiFetch('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email, password, full_name }),
        });

        showToast('Account created! Please sign in.', 'success');
        switchTab('login');
        document.getElementById('login-email').value = email;
        document.getElementById('login-password').focus();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Create Account';
    }
}
