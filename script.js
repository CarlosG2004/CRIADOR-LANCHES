/* ============================================================
   CRIADOR LANCHES — script.js
   ============================================================ */

// ── TEMA CLARO / ESCURO ──────────────────────────────────────
const html        = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeIcon   = themeToggle?.querySelector('.theme-icon');

const THEME_KEY = 'criadorLanches_theme';

function applyTheme(theme) {
  html.setAttribute('data-theme', theme);
  if (themeIcon) themeIcon.textContent = theme === 'dark' ? '🌙' : '☀️';
  localStorage.setItem(THEME_KEY, theme);
}

const savedTheme = localStorage.getItem(THEME_KEY) || 'dark';
applyTheme(savedTheme);

themeToggle?.addEventListener('click', () => {
  const current = html.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});


// ── MENU HAMBÚRGUER ─────────────────────────────────────────
const hamburger = document.getElementById('hamburger');
const navLinks  = document.getElementById('nav-links');

hamburger?.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  hamburger.classList.toggle('open', isOpen);
  hamburger.setAttribute('aria-expanded', isOpen);
});

navLinks?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    hamburger?.classList.remove('open');
  });
});

document.addEventListener('click', (e) => {
  if (!hamburger?.contains(e.target) && !navLinks?.contains(e.target)) {
    navLinks?.classList.remove('open');
    hamburger?.classList.remove('open');
  }
});


// ── NAVBAR SCROLL SHADOW ─────────────────────────────────────
const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
  if (navbar) {
    navbar.style.boxShadow = window.scrollY > 10
      ? '0 4px 24px rgba(0,0,0,0.4)'
      : 'none';
  }
}, { passive: true });


// ── FILTRO DO CARDÁPIO ───────────────────────────────────────
const filterBtns = document.querySelectorAll('.filter-btn');
const menuCards  = document.querySelectorAll('.menu-card');

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.dataset.filter;

    menuCards.forEach(card => {
      const cat = card.dataset.category;
      const show = filter === 'all' || cat === filter;

      if (show) {
        card.classList.remove('hidden');
        card.style.animation = 'fadeUp 0.4s ease both';
      } else {
        card.classList.add('hidden');
      }
    });
  });
});


// ── ANIMAÇÃO DE ENTRADA (Intersection Observer) ──────────────
const animateEls = document.querySelectorAll('.feature-card, .menu-card, .banner-text, .banner-imgs');

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          entry.target.style.animationDelay = `${i * 0.08}s`;
          entry.target.style.animation = 'fadeUp 0.5s ease both';
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  animateEls.forEach(el => {
    el.style.opacity = '0';
    observer.observe(el);
  });
}


/* ============================================================
   🛒 SISTEMA DE CARRINHO
   ============================================================ */

let cart = []; // Array de { id, name, price, emoji, qty }

// Elementos do DOM
const cartDrawer  = document.getElementById('cartDrawer');
const cartOverlay = document.getElementById('cartOverlay');
const cartBadge   = document.getElementById('cartBadge');
const cartList    = document.getElementById('cartList');
const cartEmpty   = document.getElementById('cartEmpty');
const cartTotal   = document.getElementById('cartTotal');
const cartNavBtn  = document.getElementById('cartNavBtn');
const cartClose   = document.getElementById('cartClose');
const btnCheckout = document.getElementById('btnCheckout');
const btnClearCart = document.getElementById('btnClearCart');

// ── Abrir / fechar drawer ────────────────────────────────────
function openCart() {
  cartDrawer?.classList.add('open');
  cartOverlay?.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  cartDrawer?.classList.remove('open');
  cartOverlay?.classList.remove('open');
  document.body.style.overflow = '';
}

cartNavBtn?.addEventListener('click', openCart);
cartClose?.addEventListener('click', closeCart);
cartOverlay?.addEventListener('click', closeCart);

// Fecha com ESC
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeCart();
});

// ── Toast ────────────────────────────────────────────────────
function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => toast.classList.remove('show'), 2200);
}

// ── Adicionar ao carrinho ────────────────────────────────────
function addToCart(btn) {
  const card  = btn.closest('.menu-card');
  if (!card) return;

  const name  = card.dataset.name;
  const price = parseFloat(card.dataset.price);
  const emoji = card.dataset.emoji;
  const id    = name.toLowerCase().replace(/\s+/g, '-');

  const existing = cart.find(i => i.id === id);

  if (existing) {
    existing.qty++;
  } else {
    cart.push({ id, name, price, emoji, qty: 1 });
  }

  // Feedback visual no botão
  btn.classList.add('added');
  btn.innerHTML = '<span class="cart-icon-btn">✅</span> Adicionado!';
  setTimeout(() => {
    btn.classList.remove('added');
    btn.innerHTML = '<span class="cart-icon-btn">🛒</span> Adicionar';
  }, 1400);

  renderCart();
  showToast(`${emoji} ${name} adicionado ao carrinho!`);
}

// ── Alterar quantidade ───────────────────────────────────────
function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== id);
  }

  renderCart();
}

// ── Limpar carrinho ──────────────────────────────────────────
function clearCart() {
  if (cart.length === 0) return;
  cart = [];
  renderCart();
  showToast('🗑️ Carrinho limpo!');
}

// ── Renderizar lista ─────────────────────────────────────────
function renderCart() {
  if (!cartList) return;

  const totalQty   = cart.reduce((acc, i) => acc + i.qty, 0);
  const totalPrice = cart.reduce((acc, i) => acc + i.price * i.qty, 0);

  // Badge
  if (cartBadge) {
    cartBadge.textContent = totalQty;
    cartBadge.classList.toggle('hidden', totalQty === 0);
  }

  // Total
  if (cartTotal) {
    cartTotal.textContent = `R$ ${totalPrice.toFixed(2).replace('.', ',')}`;
  }

  // Empty state
  if (cartEmpty) cartEmpty.style.display = cart.length === 0 ? 'flex' : 'none';

  // Botões footer
  if (btnCheckout)  btnCheckout.disabled  = cart.length === 0;
  if (btnClearCart) btnClearCart.disabled = cart.length === 0;

  // Itens
  cartList.innerHTML = '';

  cart.forEach(item => {
    const li = document.createElement('li');
    li.className = 'cart-item';
    li.innerHTML = `
      <div class="cart-item-emoji">${item.emoji}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">R$ ${(item.price * item.qty).toFixed(2).replace('.', ',')}</div>
      </div>
      <div class="cart-item-qty">
        <button class="qty-btn" onclick="changeQty('${item.id}', -1)" aria-label="Diminuir quantidade">−</button>
        <span class="qty-num">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty('${item.id}', 1)" aria-label="Aumentar quantidade">+</button>
      </div>
    `;
    cartList.appendChild(li);
  });
}

// ── Enviar pedido pelo WhatsApp ──────────────────────────────
function sendWhatsApp() {
  if (cart.length === 0) return;

  const totalPrice = cart.reduce((acc, i) => acc + i.price * i.qty, 0);

  let msg = '*Ola, Criador Lanches! Tudo bem?*\n\n';
  msg += 'Acabei de dar uma olhada no cardapio e gostaria de fazer o seguinte pedido:\n\n';
  msg += '━━━━━━━━━━━━━━━━━━━━━\n';
  msg += '*Meu Pedido:*\n';
  msg += '━━━━━━━━━━━━━━━━━━━━━\n\n';

  cart.forEach(item => {
    const subtotal = (item.price * item.qty).toFixed(2).replace('.', ',');
    msg += `*${item.name}*\n`;
    msg += `   Qtd: ${item.qty}x  ->  R$ ${subtotal}\n\n`;
  });

  msg += '━━━━━━━━━━━━━━━━━━━━━\n';
  msg += `*Total: R$ ${totalPrice.toFixed(2).replace('.', ',')}*\n`;
  msg += '━━━━━━━━━━━━━━━━━━━━━\n\n';
  msg += 'Por favor, confirme a disponibilidade e o tempo de entrega/retirada!\n';
  msg += 'Obrigado e ate ja!';

  const encoded = encodeURIComponent(msg);
  window.open(`https://wa.me/5551990110753?text=${encoded}`, '_blank');
}

// Inicializa
renderCart();
