/*
 * JavaScript powering interactive behaviour for the Shahitya Prakash mock‑up.
 *
 * Responsibilities:
 *  - Language toggle persistence.
 *  - Header auth state toggling with a faux sign-in flow.
 *  - Mobile navigation show/hide for small screens.
 *  - Product gallery interactions on product.html (swapping
 *    main image when thumbnails are clicked).
 *  - Cart quantity controls and simple total updates (cart.html).
 */

document.addEventListener('DOMContentLoaded', () => {
  localStorage.removeItem('theme');
  initLanguageToggle();
  initFlyoutMenus();
  initSearchToggle();
  initAccountMenu();
  initAuthControls();
  initMobileNav();
  initProductGallery();
  initCartControls();
});

function initLanguageToggle() {
  const toggles = Array.from(document.querySelectorAll('[data-toggle="language"]'));
  if (!toggles.length) return;

  const root = document.documentElement;
  const saved = localStorage.getItem('language');

  const applyLanguage = code => {
    const langCode = code === 'bn' ? 'bn' : 'en';
    const label = langCode === 'bn' ? 'Switch to English' : 'Switch to Bangla';
    toggles.forEach(btn => {
      const labelSpan = btn.querySelector('span');
      if (labelSpan) labelSpan.textContent = langCode === 'bn' ? 'বা' : 'EN';
      btn.setAttribute('aria-label', label);
    });
    root.lang = langCode;
    localStorage.setItem('language', langCode);
  };

  applyLanguage(saved === 'bn' ? 'bn' : 'en');

  toggles.forEach(btn => {
    btn.addEventListener('click', event => {
      event.preventDefault();
      const next = root.lang === 'bn' ? 'en' : 'bn';
      applyLanguage(next);
    });
  });
}

function initAuthControls() {
  const containers = Array.from(document.querySelectorAll('[data-auth-state]'));
  if (!containers.length) return;

  const dropdownLogouts = Array.from(document.querySelectorAll('[data-auth="dropdown-logout"]'));

  const setVisibility = (element, shouldShow) => {
    if (!element) return;
    element.hidden = !shouldShow;
    element.classList.toggle('is-hidden', !shouldShow);
    element.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
  };

  const applyState = loggedIn => {
    containers.forEach(container => {
      const loginBtn = container.querySelector('.auth-login');
      const registerBtn = container.querySelector('.auth-register');
      const logoutBtn = container.querySelector('.auth-logout');
      const accountMenu = container.querySelector('.account-menu');
      const accountToggle = accountMenu?.querySelector('[data-toggle="account-menu"]');

      setVisibility(loginBtn, !loggedIn);
      setVisibility(registerBtn, !loggedIn);
      setVisibility(logoutBtn, loggedIn);

      if (accountMenu) {
        setVisibility(accountMenu, loggedIn);
        if (!loggedIn) {
          accountMenu.classList.remove('is-open');
          accountToggle?.setAttribute('aria-expanded', 'false');
        }
      }

      if (accountToggle) {
        accountToggle.tabIndex = loggedIn ? 0 : -1;
        accountToggle.setAttribute('aria-hidden', loggedIn ? 'false' : 'true');
      }
    });

    dropdownLogouts.forEach(btn => setVisibility(btn, loggedIn));

    localStorage.setItem('authState', loggedIn ? 'logged-in' : 'logged-out');
  };

  const storedState = localStorage.getItem('authState');
  applyState(storedState === 'logged-in');

  const handleLogin = event => {
    event.preventDefault();
    applyState(true);
  };

  containers.forEach(container => {
    container.querySelectorAll('.auth-login, .auth-register').forEach(btn => {
      btn.addEventListener('click', handleLogin);
    });

    const logoutBtn = container.querySelector('.auth-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', event => {
        event.preventDefault();
        applyState(false);
        document.dispatchEvent(new Event('close-account-menu'));
      });
    }
  });

  dropdownLogouts.forEach(btn => {
    btn.addEventListener('click', event => {
      event.preventDefault();
      applyState(false);
      document.dispatchEvent(new Event('close-account-menu'));
      if (btn.closest('.mobile-nav')) {
        document.dispatchEvent(new Event('close-mobile-nav'));
      }
    });
  });
}

function initSearchToggle() {
  const wrappers = Array.from(document.querySelectorAll('.search-wrapper'));
  if (!wrappers.length) return;

  const entries = wrappers
    .map(wrapper => {
      const toggle = wrapper.querySelector('.search-toggle');
      const form = wrapper.querySelector('.search-form');
      const input = form ? form.querySelector('input[type="search"]') : null;
      if (!toggle || !form) return null;
      toggle.setAttribute('aria-expanded', 'false');
      return { wrapper, toggle, form, input };
    })
    .filter(Boolean);

  if (!entries.length) return;

  const closeEntry = (entry, focusToggle = false) => {
    if (!entry.wrapper.classList.contains('is-active')) return;
    entry.wrapper.classList.remove('is-active');
    entry.toggle.setAttribute('aria-expanded', 'false');
    if (focusToggle) entry.toggle.focus();
  };

  const closeAll = () => entries.forEach(entry => closeEntry(entry));

  entries.forEach(entry => {
    entry.toggle.addEventListener('click', event => {
      event.preventDefault();
      const willOpen = !entry.wrapper.classList.contains('is-active');
      closeAll();
      if (willOpen) {
        document.dispatchEvent(new Event('close-account-menu'));
        entry.wrapper.classList.add('is-active');
        entry.toggle.setAttribute('aria-expanded', 'true');
        entry.input?.focus({ preventScroll: true });
      }
    });
  });

  document.addEventListener('click', event => {
    entries.forEach(entry => {
      if (!entry.wrapper.contains(event.target)) {
        closeEntry(entry);
      }
    });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      entries.forEach(entry => closeEntry(entry, true));
    }
  });

  document.addEventListener('close-search', () => closeAll());
}

function initAccountMenu() {
  const menu = document.querySelector('.account-menu');
  if (!menu) return;
  const toggle = menu.querySelector('[data-toggle="account-menu"]');
  const dropdown = menu.querySelector('.account-dropdown');
  if (!toggle || !dropdown) return;
  toggle.setAttribute('aria-expanded', 'false');

  const close = (focusToggle = false) => {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (focusToggle) toggle.focus();
  };

  toggle.addEventListener('click', event => {
    event.preventDefault();
    const willOpen = !menu.classList.contains('is-open');
    document.dispatchEvent(new CustomEvent('close-account-menu', { detail: menu }));
    if (willOpen) {
      document.dispatchEvent(new Event('close-search'));
    }
    if (willOpen) {
      menu.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      const firstLink = dropdown.querySelector('a, button');
      if (firstLink) {
        firstLink.focus();
      }
    } else {
      close();
    }
  });

  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) {
      close();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      close(true);
    }
  });

  document.addEventListener('close-account-menu', evt => {
    if (evt.detail === menu) return;
    close();
  });
}

function initFlyoutMenus() {
  const items = Array.from(document.querySelectorAll('.nav-item--flyout'));
  if (!items.length) return;
  const collapseQuery = window.matchMedia('(max-width: 1100px)');

  const setOpen = (item, trigger, open) => {
    item.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
  };

  items.forEach(item => {
    const trigger = item.querySelector('.nav-trigger');
    if (!trigger) return;
    setOpen(item, trigger, false);

    const openFlyout = () => {
      if (collapseQuery.matches) return;
      items.forEach(other => {
        if (other === item) return;
        const otherTrigger = other.querySelector('.nav-trigger');
        if (otherTrigger) setOpen(other, otherTrigger, false);
      });
      setOpen(item, trigger, true);
    };

    const closeFlyout = () => setOpen(item, trigger, false);

    item.addEventListener('mouseenter', openFlyout);
    item.addEventListener('mouseleave', closeFlyout);

    trigger.addEventListener('click', event => {
      event.preventDefault();
      const shouldOpen = !item.classList.contains('is-open');
      items.forEach(other => {
        const otherTrigger = other.querySelector('.nav-trigger');
        if (other !== item && otherTrigger) {
          setOpen(other, otherTrigger, false);
        }
      });
      setOpen(item, trigger, shouldOpen);
    });

    item.addEventListener('focusin', openFlyout);
    item.addEventListener('focusout', () => {
      requestAnimationFrame(() => {
        if (!item.contains(document.activeElement)) {
          closeFlyout();
        }
      });
    });
  });

  document.addEventListener('click', event => {
    items.forEach(item => {
      if (!item.contains(event.target)) {
        const trigger = item.querySelector('.nav-trigger');
        if (trigger) setOpen(item, trigger, false);
      }
    });
  });

  document.addEventListener('close-flyouts', () => {
    items.forEach(item => {
      const trigger = item.querySelector('.nav-trigger');
      if (trigger) setOpen(item, trigger, false);
    });
  });
}

function initMobileNav() {
  const menuButton = document.querySelector('[data-toggle="mobile-menu"]');
  const mobileNav = document.querySelector('.mobile-nav');
  if (!menuButton || !mobileNav) return;

  const collapseSubmenus = () => {
    mobileNav.querySelectorAll('.mobile-submenu').forEach(submenu => {
      submenu.classList.remove('is-open');
      const trigger = submenu.previousElementSibling;
      if (trigger && trigger.classList.contains('mobile-accordion')) {
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  };

  const closeNav = () => {
    if (!mobileNav.classList.contains('show')) return;
    mobileNav.classList.remove('show');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
    document.body.classList.remove('no-scroll');
    document.dispatchEvent(new Event('close-flyouts'));
    document.dispatchEvent(new Event('close-account-menu'));
    document.dispatchEvent(new Event('close-search'));
    collapseSubmenus();
  };

  const openNav = () => {
    if (mobileNav.classList.contains('show')) return;
    mobileNav.classList.add('show');
    menuButton.setAttribute('aria-expanded', 'true');
    menuButton.setAttribute('aria-label', 'Close menu');
    document.body.classList.add('no-scroll');
    document.dispatchEvent(new Event('close-flyouts'));
    document.dispatchEvent(new Event('close-account-menu'));
    document.dispatchEvent(new Event('close-search'));
  };

  menuButton.addEventListener('click', () => {
    if (mobileNav.classList.contains('show')) {
      closeNav();
    } else {
      openNav();
    }
  });

  mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      closeNav();
    });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const wasOpen = mobileNav.classList.contains('show');
      closeNav();
      if (wasOpen) {
        menuButton.focus();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1100) {
      closeNav();
    }
  });

  document.addEventListener('close-mobile-nav', closeNav);

  initMobileAccordions(mobileNav);
}

function initMobileAccordions(root = document) {
  const triggers = Array.from(root.querySelectorAll('.mobile-accordion'));
  if (!triggers.length) return;
  triggers.forEach(trigger => {
    if (trigger.dataset.accordionInit === 'true') return;
    const submenu = trigger.nextElementSibling;
    if (!submenu || !submenu.classList.contains('mobile-submenu')) return;
    trigger.dataset.accordionInit = 'true';
    trigger.addEventListener('click', () => {
      const isOpen = submenu.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(isOpen));
    });
  });
}

function initProductGallery() {
  const mainImg = document.querySelector('.product-main-img');
  const thumbContainer = document.querySelector('.product-thumbnails');
  if (!mainImg || !thumbContainer) return;
  thumbContainer.addEventListener('click', (e) => {
    const img = e.target.closest('img');
    if (!img) return;
    const src = img.getAttribute('data-large') || img.getAttribute('src');
    mainImg.setAttribute('src', src);
    // mark selected
    thumbContainer.querySelectorAll('img').forEach(i => i.classList.remove('active'));
    img.classList.add('active');
  });
}

function initCartControls() {
  const cartTable = document.querySelector('.cart-table');
  if (!cartTable) return;
  function updateTotals() {
    let subtotal = 0;
    cartTable.querySelectorAll('tbody tr').forEach(row => {
      const price = parseFloat(row.dataset.price);
      const qtyInput = row.querySelector('.qty-input');
      const qty = parseInt(qtyInput.value) || 1;
      const lineTotal = price * qty;
      row.querySelector('.line-total').textContent = lineTotal.toFixed(2);
      subtotal += lineTotal;
    });
    const subtotalEl = document.querySelector('.subtotal');
    const totalEl = document.querySelector('.total');
    if (subtotalEl) subtotalEl.textContent = subtotal.toFixed(2);
    if (totalEl) totalEl.textContent = subtotal.toFixed(2);
  }
  cartTable.addEventListener('click', (e) => {
    if (e.target.matches('.qty-decrease')) {
      const input = e.target.closest('tr').querySelector('.qty-input');
      input.value = Math.max(1, parseInt(input.value) - 1);
      updateTotals();
    }
    if (e.target.matches('.qty-increase')) {
      const input = e.target.closest('tr').querySelector('.qty-input');
      input.value = parseInt(input.value) + 1;
      updateTotals();
    }
    if (e.target.matches('.remove-item')) {
      e.target.closest('tr').remove();
      updateTotals();
    }
  });
  cartTable.addEventListener('change', (e) => {
    if (e.target.matches('.qty-input')) {
      updateTotals();
    }
  });
  updateTotals();
}
