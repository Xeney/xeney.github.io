/**
 * Portfolio - DAMIR VARLAMOV
 * Interactive JavaScript
 */

document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initCursor();
    initMobileMenu();
    initHeaderMenus();
    initHeaderScroll();
    initSmoothScroll();
    initScrollTop();
    initScrollProgress();
    initMarquee();
    initFormSubmit();
    initRevealAnimations();
    initFaqToggle();
    initTestimonials();
    initPriceCalculator();
    initHeroParticles();
    initHeroEasterEgg();
    initButtonParticleEffects();
    initCallButtonReveal();
    initWorksFilter();
});

// ========================================
// THEME TOGGLE
// ========================================
function initThemeToggle() {
    const btn = document.getElementById('themeToggle');
    if (!btn) return;
    
    const saved = localStorage.getItem('theme');
    if (saved) {
        document.documentElement.setAttribute('data-theme', saved);
    }
    
    updateThemeIcon();
    
    btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        updateThemeIcon();
    });
}

function updateThemeIcon() {
    const btn = document.getElementById('themeToggle');
    if (!btn) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    btn.setAttribute('aria-label', isDark ? 'Светлая тема' : 'Тёмная тема');
}

// ========================================
// CURSOR
// ========================================
function initCursor() {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    
    const dot = document.querySelector('.cursor-dot');
    const ring = document.querySelector('.cursor-ring');
    
    if (!dot || !ring) return;
    
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cursorEnabled = !reducedMotionQuery.matches;
    
    function setCursorVisibility(visible) {
        cursorEnabled = visible;
        dot.style.display = visible ? '' : 'none';
        ring.style.display = visible ? '' : 'none';
    }
    
    reducedMotionQuery.addEventListener('change', (e) => {
        setCursorVisibility(!e.matches);
    });
    
    if (!cursorEnabled) {
        setCursorVisibility(false);
        return;
    }
    
    let mouseX = 0, mouseY = 0;
    let dotX = 0, dotY = 0;
    let ringX = 0, ringY = 0;
    
    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });
    
    function animate() {
        if (!cursorEnabled) return;
        
        dotX += (mouseX - dotX) * 0.3;
        dotY += (mouseY - dotY) * 0.3;
        ringX += (mouseX - ringX) * 0.12;
        ringY += (mouseY - ringY) * 0.12;
        
        dot.style.left = dotX + 'px';
        dot.style.top = dotY + 'px';
        ring.style.left = ringX + 'px';
        ring.style.top = ringY + 'px';
        
        requestAnimationFrame(animate);
    }
    animate();
    
    document.querySelectorAll('a, button, .work-card, .service-card, .stack-item, .case-card-mini').forEach(el => {
        el.addEventListener('mouseenter', () => { if (cursorEnabled) ring.classList.add('hover'); });
        el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
    });
}

// ========================================
// HEADER DROPDOWNS
// ========================================
function closeHeaderDropdowns(except) {
    document.querySelectorAll('.header .nav-dropdown.is-open').forEach((dropdown) => {
        if (dropdown === except) return;
        dropdown.classList.remove('is-open');
        const toggle = dropdown.querySelector('.nav-dropdown-toggle');
        const panel = dropdown.querySelector('.services-menu');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
        if (panel) panel.setAttribute('aria-hidden', 'true');
    });
}

function initHeaderMenus() {
    const dropdowns = Array.from(document.querySelectorAll('.header .nav-dropdown'));
    if (!dropdowns.length) return;
    
    const closeDropdown = (dropdown) => {
        dropdown.classList.remove('is-open');
        const toggle = dropdown.querySelector('.nav-dropdown-toggle');
        const panel = dropdown.querySelector('.services-menu');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
        if (panel) panel.setAttribute('aria-hidden', 'true');
    };
    
    const openDropdown = (dropdown) => {
        closeHeaderDropdowns(dropdown);
        dropdown.classList.add('is-open');
        const toggle = dropdown.querySelector('.nav-dropdown-toggle');
        const panel = dropdown.querySelector('.services-menu');
        if (toggle) toggle.setAttribute('aria-expanded', 'true');
        if (panel) panel.setAttribute('aria-hidden', 'false');
    };
    
    dropdowns.forEach((dropdown) => {
        const toggle = dropdown.querySelector('.nav-dropdown-toggle');
        const panel = dropdown.querySelector('.services-menu');
        if (!toggle || !panel) return;
        
        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (dropdown.classList.contains('is-open')) {
                closeDropdown(dropdown);
            } else {
                openDropdown(dropdown);
            }
        });
        
        panel.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => closeDropdown(dropdown));
        });
        
        dropdown.addEventListener('focusout', () => {
            window.setTimeout(() => {
                if (!dropdown.contains(document.activeElement)) {
                    closeDropdown(dropdown);
                }
            }, 0);
        });
    });
    
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.header .nav-dropdown')) {
            closeHeaderDropdowns();
        }
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const openDropdown = document.querySelector('.header .nav-dropdown.is-open');
        if (!openDropdown) return;
        const toggle = openDropdown.querySelector('.nav-dropdown-toggle');
        closeDropdown(openDropdown);
        if (toggle && window.matchMedia('(min-width: 1025px)').matches) {
            toggle.focus();
        }
    });
    
    window.matchMedia('(min-width: 1025px)').addEventListener('change', () => {
        closeHeaderDropdowns();
    });
}

// ========================================
// MOBILE MENU
// ========================================
function initMobileMenu() {
    const menuToggle = document.getElementById('menuToggle');
    const nav = document.getElementById('nav');
    
    if (!menuToggle || !nav) return;
    
    const setMenuState = (open) => {
        nav.classList.toggle('active', open);
        menuToggle.classList.toggle('active', open);
        menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
        document.body.style.overflow = open ? 'hidden' : '';
        
        if (!open) {
            closeHeaderDropdowns();
        }
    };
    
    menuToggle.addEventListener('click', () => {
        const willOpen = !nav.classList.contains('active');
        setMenuState(willOpen);
        
        if (willOpen) {
            const firstLink = nav.querySelector('a[href]');
            if (firstLink) {
                window.requestAnimationFrame(() => firstLink.focus());
            }
        }
    });
    
    nav.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setMenuState(false));
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('active')) {
            setMenuState(false);
            menuToggle.focus();
            return;
        }
        
        if (e.key !== 'Tab' || !nav.classList.contains('active')) return;
        
        const logo = document.querySelector('.header .logo');
        const navFocusables = Array.from(nav.querySelectorAll('a[href], button:not([disabled])'))
            .filter((el) => el.getClientRects().length > 0);
        const focusables = [logo, ...navFocusables, menuToggle].filter((el) => el && el.getClientRects().length > 0);
        
        if (!focusables.length) return;
        
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement;
        
        if (!focusables.includes(current)) {
            e.preventDefault();
            (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && current === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && current === last) {
            e.preventDefault();
            first.focus();
        }
    });
    
    window.matchMedia('(max-width: 1024px)').addEventListener('change', (e) => {
        if (!e.matches) {
            setMenuState(false);
        }
    });
}

// ========================================
// HEADER SCROLL
// ========================================
function initHeaderScroll() {
    const header = document.getElementById('header');
    if (!header) return;
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

// ========================================
// SMOOTH SCROLL
// ========================================
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            
            const target = document.querySelector(href);
            if (target) {
                e.preventDefault();
                const headerHeight = document.getElementById('header')?.offsetHeight || 80;
                const targetPosition = target.getBoundingClientRect().top + window.scrollY - headerHeight;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// ========================================
// SCROLL TOP
// ========================================
function initScrollTop() {
    const scrollBtn = document.getElementById('scrollTop');
    if (!scrollBtn) return;
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 500) {
            scrollBtn.classList.add('visible');
        } else {
            scrollBtn.classList.remove('visible');
        }
    });
    
    scrollBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ========================================
// SCROLL PROGRESS BAR
// ========================================
function initScrollProgress() {
    const header = document.getElementById('header');
    if (!header) return;
    
    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    header.appendChild(progress);
    
    function updateProgress() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        progress.style.width = percent + '%';
    }
    
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
}

// ========================================
// MARQUEE
// ========================================
function initMarquee() {
    const track = document.getElementById('marqueeTrack');
    if (!track) return;
    
    const content = track.innerHTML;
    const minClones = 4;
    let clones = 1;
    while (track.scrollWidth < window.innerWidth * 2 && clones < minClones) {
        track.insertAdjacentHTML('beforeend', content);
        clones++;
    }
}

// ========================================
// FORM SUBMIT
// ========================================
function initFormSubmit() {
    const form = document.getElementById('contactForm');
    if (!form) return;
    
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const groups = form.querySelectorAll('.form-group');
        let valid = true;
        
        groups.forEach(g => {
            const input = g.querySelector('input, textarea');
            if (input && input.required && !input.value.trim()) {
                g.classList.add('invalid');
                valid = false;
            } else {
                g.classList.remove('invalid');
            }
        });
        
        if (!valid) return;
        
        const submitBtn = form.querySelector('.form-submit-btn');
        const btnText = submitBtn.querySelector('.btn-text');
        const btnLoader = submitBtn.querySelector('.btn-loader');
        
        btnText.style.display = 'none';
        btnLoader.style.display = '';
        submitBtn.disabled = true;
        
        setTimeout(() => {
            const formData = new FormData(form);
            const name = formData.get('name');
            const contact = formData.get('contact');
            const message = String(formData.get('message') || '').trim();

            let bodyText = `Имя: ${name}\nКонтакт: ${contact}`;
            if (message) bodyText += `\n\nСообщение:\n${message}`;

            const subject = encodeURIComponent(`Портфолио: сообщение от ${name}`);
            const body = encodeURIComponent(bodyText);
            
            showNotification('Почтовый клиент открыт! Нажмите «Отправить».', 'success');
            createConfettiRain();

            btnText.style.display = '';
            btnLoader.style.display = 'none';
            submitBtn.disabled = false;
            
            window.location.href = `mailto:damir.itwar@yandex.ru?subject=${subject}&body=${body}`;
            form.reset();
        }, 600);
    });
    
    form.querySelectorAll('input, textarea').forEach(input => {
        input.addEventListener('input', () => {
            const group = input.closest('.form-group');
            if (group && input.value.trim()) {
                group.classList.remove('invalid');
            }
        });
    });
}

// ========================================
// NOTIFICATION
// ========================================
function showNotification(message, type) {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(notification);
    
    if (!document.querySelector('#notification-style')) {
        const style = document.createElement('style');
        style.id = 'notification-style';
        style.textContent = `
            .notification {
                position: fixed;
                bottom: 30px;
                left: 50%;
                transform: translateX(-50%);
                background: #171027;
                border: 1px solid var(--accent-secondary);
                padding: 16px 24px;
                border-radius: 12px;
                display: flex;
                align-items: center;
                gap: 16px;
                z-index: 10000;
                box-shadow: 0 8px 30px rgba(0,0,0,0.5);
                animation: slideUp 0.3s ease;
            }
            .notification button {
                background: none;
                border: none;
                color: rgba(255,255,255,0.6);
                cursor: pointer;
            }
            @keyframes slideUp {
                from { opacity: 0; transform: translateX(-50%) translateY(20px); }
                to { opacity: 1; transform: translateX(-50%) translateY(0); }
            }
        `;
        document.head.appendChild(style);
    }
    
    setTimeout(() => notification.remove(), 5000);
}

// ========================================
// REVEAL ANIMATIONS
// ========================================
function initRevealAnimations() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(max-width: 768px)').matches) return;
    
    const observerOptions = {
        root: null,
        rootMargin: '0px 0px -50px 0px',
        threshold: 0.1
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);
    
    const revealElements = document.querySelectorAll(
        '.stack-item, .work-card, .service-card, .testimonial-card, .about-text, .about-image, .case-card-mini, .process-step'
    );
    
    revealElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
    
    const style = document.createElement('style');
    style.textContent = `
        .revealed {
            opacity: 1 !important;
            transform: translateY(0) !important;
        }
    `;
    document.head.appendChild(style);
}

// ========================================
// FAQ TOGGLE
// ========================================
function initFaqToggle() {
    const faqItems = document.querySelectorAll('.faq-item');
    
    function updateAria() {
        faqItems.forEach(item => {
            const question = item.querySelector('.faq-question');
            if (question) {
                question.setAttribute('aria-expanded', item.classList.contains('active'));
            }
        });
    }
    
    faqItems.forEach(item => {
        const question = item.querySelector('.faq-question');
        if (!question) return;
        
        question.addEventListener('click', () => {
            const isActive = item.classList.contains('active');
            
            faqItems.forEach(i => i.classList.remove('active'));
            
            if (!isActive) {
                item.classList.add('active');
            }
            
            updateAria();
        });
    });
    
    updateAria();
}

// ========================================
// TESTIMONIALS SLIDER
// ========================================
function initTestimonials() {
    const slider = document.getElementById('testimonialSlider');
    const track = document.getElementById('testimonialTrack');
    if (!slider || !track) return;

    const slides = Array.from(track.querySelectorAll('.testimonial-slide'));
    if (slides.length < 2) return;

    const tabs = Array.from(slider.querySelectorAll('.testimonial-tab'));
    const auto = document.getElementById('testimonialAuto');
    const viewport = track.parentElement;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const AUTO_DELAY = 6500;
    let index = 0;
    let autoTimer = null;
    let dragging = false;
    let startX = 0;
    let lastX = 0;
    let startOffset = 0;
    let moved = 0;

    if (auto) {
        if (reduceMotion) {
            auto.checked = false;
            auto.disabled = true;
        } else if (localStorage.getItem('reviewsAutoplay') === 'off') {
            auto.checked = false;
        }
    }

    const stepWidth = () => slides[0].getBoundingClientRect().width;

    const syncHeight = () => {
        const height = slides.reduce((max, slide) => Math.max(max, slide.getBoundingClientRect().height), 0);
        if (height > 0) viewport.style.height = `${height}px`;
    };

    const setTransform = (offset, animate = true) => {
        track.style.transition = animate ? '' : 'none';
        track.style.transform = `translateX(-${offset}px)`;
    };

    const update = (animate = true) => {
        setTransform(index * stepWidth(), animate);
        syncHeight();

        slides.forEach((slide, i) => {
            slide.setAttribute('aria-hidden', String(i !== index));
        });

        tabs.forEach((tab, i) => {
            tab.classList.toggle('is-active', i === index);
            tab.setAttribute('aria-selected', String(i === index));
        });
    };

    const go = (nextIndex, animate = true) => {
        index = (nextIndex + slides.length) % slides.length;
        update(animate);
        restartAuto();
    };

    const stopAuto = () => {
        if (autoTimer) clearInterval(autoTimer);
        autoTimer = null;
    };

    const startAuto = () => {
        stopAuto();
        if (!auto?.checked || reduceMotion || document.hidden) return;
        autoTimer = setInterval(() => {
            index = (index + 1) % slides.length;
            update();
        }, AUTO_DELAY);
    };

    const restartAuto = () => {
        if (auto?.checked) startAuto();
    };

    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => go(i));
    });

    auto?.addEventListener('change', () => {
        localStorage.setItem('reviewsAutoplay', auto.checked ? 'on' : 'off');
        if (auto.checked) {
            startAuto();
        } else {
            stopAuto();
        }
    });

    const beginDrag = (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        dragging = true;
        startX = event.clientX;
        lastX = event.clientX;
        moved = 0;
        startOffset = index * stepWidth();
        stopAuto();
        viewport.classList.add('is-dragging');
        track.style.transition = 'none';
        viewport.setPointerCapture?.(event.pointerId);
    };

    const moveDrag = (event) => {
        if (!dragging) return;
        lastX = event.clientX;
        const delta = event.clientX - startX;
        moved = Math.max(moved, Math.abs(delta));
        const max = (slides.length - 1) * stepWidth();
        let offset = startOffset - delta;
        if (offset < 0) offset *= 0.35;
        if (offset > max) offset = max + (offset - max) * 0.35;
        setTransform(offset, false);
    };

    const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        viewport.classList.remove('is-dragging');
        const delta = lastX - startX;
        const threshold = Math.min(70, stepWidth() * 0.16);
        if (delta < -threshold) {
            index = Math.min(index + 1, slides.length - 1);
        } else if (delta > threshold) {
            index = Math.max(index - 1, 0);
        }
        update();
        restartAuto();
    };

    viewport.addEventListener('pointerdown', beginDrag);
    viewport.addEventListener('pointermove', moveDrag);
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('lostpointercapture', endDrag);

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopAuto();
        } else {
            restartAuto();
        }
    });

    if ('IntersectionObserver' in window) {
        const heightObserver = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) syncHeight();
        });
        heightObserver.observe(viewport);
    }

    window.addEventListener('resize', () => update(false));
    window.addEventListener('load', () => update(false));
    document.fonts?.ready.then(() => update(false));
    update(false);
    startAuto();
}

// ========================================
// PRICE CALCULATOR (WIZARD)
// ========================================
function initPriceCalculator() {
    const wizard = document.querySelector('.calc-wizard');
    if (!wizard) return;

    const steps = wizard.querySelectorAll('.calc-step');
    const progressSteps = wizard.querySelectorAll('.calc-progress-step');
    const prevBtn = document.getElementById('calcPrev');
    const nextBtn = document.getElementById('calcNext');
    const detailsContainer = document.getElementById('calcDetails');
    const totalEl = document.getElementById('calcTotal');
    const summaryEl = document.getElementById('calcSummary');
    const counterEl = document.getElementById('calcStepCounter');

    let currentStep = 1;
    const totalSteps = steps.length;

    const projectData = {
        vizitka: {
            title: 'Сайт-визитка',
            base: 5000,
            questions: [
                {
                    id: 'sections',
                    title: 'Сколько секций планируется?',
                    options: [
                        { value: 0, label: '3–4 секции' },
                        { value: 3000, label: '5–6 секций' },
                        { value: 6000, label: '7 и более' }
                    ]
                },
                {
                    id: 'form',
                    title: 'Нужна форма обратной связи?',
                    options: [
                        { value: 0, label: 'Нет' },
                        { value: 1000, label: 'Да, простая форма' },
                        { value: 3000, label: 'Да, с интеграцией в мессенджер' }
                    ]
                }
            ]
        },
        landing: {
            title: 'Landing Page',
            base: 5000,
            questions: [
                {
                    id: 'screens',
                    title: 'Количество экранов',
                    options: [
                        { value: 0, label: 'До 5 экранов' },
                        { value: 3000, label: '6–8 экранов' },
                        { value: 6000, label: '9 и более' }
                    ]
                },
                {
                    id: 'analytics',
                    title: 'Нужна настройка аналитики?',
                    options: [
                        { value: 0, label: 'Нет' },
                        { value: 2000, label: 'Метрика + цели' },
                        { value: 4000, label: 'Метрика + цели + Яндекс Директ' }
                    ]
                }
            ]
        },
        corp: {
            title: 'Корпоративный сайт',
            base: 5000,
            questions: [
                {
                    id: 'pages',
                    title: 'Количество страниц',
                    options: [
                        { value: 0, label: 'До 5 страниц' },
                        { value: 5000, label: '6–10 страниц' },
                        { value: 10000, label: '11 и более' }
                    ]
                },
                {
                    id: 'catalog',
                    title: 'Нужен каталог услуг/товаров?',
                    options: [
                        { value: 0, label: 'Нет' },
                        { value: 5000, label: 'Да, до 20 позиций' },
                        { value: 10000, label: 'Да, много позиций' }
                    ]
                }
            ]
        },
        shop: {
            title: 'Интернет-магазин',
            base: 15000,
            questions: [
                {
                    id: 'products',
                    title: 'Количество товаров',
                    options: [
                        { value: 0, label: 'До 50 товаров' },
                        { value: 5000, label: '51–200 товаров' },
                        { value: 10000, label: 'Более 200' }
                    ]
                },
                {
                    id: 'import',
                    title: 'Нужен импорт товаров?',
                    options: [
                        { value: 0, label: 'Нет, добавлю вручную' },
                        { value: 5000, label: 'Да, из Excel / CSV' }
                    ]
                }
            ]
        },
        bot: {
            title: 'Чат-бот Telegram',
            base: 3000,
            questions: [
                {
                    id: 'scenarios',
                    title: 'Количество сценариев/разделов',
                    options: [
                        { value: 0, label: 'До 5 сценариев' },
                        { value: 3000, label: '6–10 сценариев' },
                        { value: 6000, label: 'Более 10' }
                    ]
                },
                {
                    id: 'botAi',
                    title: 'Нужно подключение ИИ (ChatGPT)?',
                    options: [
                        { value: 0, label: 'Нет' },
                        { value: 10000, label: 'Да, интеграция ChatGPT' }
                    ]
                }
            ]
        },
        custom: {
            title: 'Разработка на заказ',
            base: 0,
            hourly: true,
            questions: [
                {
                    id: 'taskType',
                    title: 'Тип задачи',
                    options: [
                        { value: 0, label: 'Backend / API' },
                        { value: 0, label: 'Интеграция сервисов' },
                        { value: 0, label: 'Автоматизация процессов' },
                        { value: 0, label: 'Доработка существующего проекта' }
                    ]
                },
                {
                    id: 'hours',
                    title: 'Оценочный объём работ',
                    options: [
                        { value: 10000, label: '10–20 часов' },
                        { value: 30000, label: '20–40 часов' },
                        { value: 60000, label: '40+ часов' }
                    ]
                }
            ]
        }
    };

    const addonLabels = {
        admin: 'Панель управления (Админка)',
        crm: 'Интеграция с CRM / Telegram-уведомления',
        payments: 'Приём платежей',
        interactive: 'Сложные интерактивные элементы',
        ai: 'Интеграция API / Нейросетей'
    };

    function formatPrice(value) {
        return value.toLocaleString('ru-RU').replace(/\s/g, ' ');
    }

    function getSelectedType() {
        const checked = wizard.querySelector('input[name="projectType"]:checked');
        return checked ? checked.value : 'vizitka';
    }

    function renderDetails() {
        const type = getSelectedType();
        const data = projectData[type];
        if (!data || !data.questions) {
            detailsContainer.innerHTML = '';
            return;
        }

        detailsContainer.innerHTML = data.questions.map((q, qIndex) => `
            <div class="calc-detail-group">
                <h4>${q.title}</h4>
                <div class="calc-detail-options">
                    ${q.options.map((opt, i) => `
                        <label class="calc-detail-option">
                            <input type="radio" name="detail_${q.id}" value="${opt.value}" ${i === 0 ? 'checked' : ''}>
                            <span>${opt.label}</span>
                        </label>
                    `).join('')}
                </div>
            </div>
        `).join('');

        detailsContainer.querySelectorAll('.calc-detail-option input').forEach(input => {
            input.addEventListener('change', updateSelectedState);
        });
        updateSelectedState();
    }

    function updateSelectedState() {
        wizard.querySelectorAll('.calc-card').forEach(card => {
            const input = card.querySelector('input');
            card.classList.toggle('selected', input.checked);
        });
        wizard.querySelectorAll('.calc-detail-option').forEach(label => {
            const input = label.querySelector('input');
            label.classList.toggle('selected', input.checked);
        });
        wizard.querySelectorAll('.calc-option').forEach(label => {
            const input = label.querySelector('input');
            label.classList.toggle('selected', input.checked);
        });
    }

    function calculate() {
        const type = getSelectedType();
        const data = projectData[type];
        let base = data.base;
        const summaryItems = [];

        summaryItems.push({ label: data.title, value: base });

        // Details
        data.questions.forEach(q => {
            const checked = wizard.querySelector(`input[name="detail_${q.id}"]:checked`);
            if (checked) {
                const val = parseInt(checked.value, 10);
                const label = checked.nextElementSibling.textContent;
                base += val;
                if (val > 0 || data.hourly) {
                    summaryItems.push({ label: `${q.title}: ${label}`, value: val });
                }
            }
        });

        // Addons
        let addonsTotal = 0;
        wizard.querySelectorAll('input[name="addon"]:checked').forEach(input => {
            const val = parseInt(input.value, 10);
            const id = input.getAttribute('data-id');
            addonsTotal += val;
            summaryItems.push({ label: addonLabels[id], value: val });
        });

        const total = base + addonsTotal;

        if (totalEl) totalEl.textContent = '~' + formatPrice(total) + ' ₽';

        if (summaryEl) {
            const list = summaryItems.map(item => `
                <li><span>${item.label}</span><strong>${item.value > 0 ? '+' + formatPrice(item.value) + ' ₽' : 'включено'}</strong></li>
            `).join('');
            summaryEl.innerHTML = `<ul>${list}<li class="calc-summary-total"><span>Примерная стоимость</span><strong>~${formatPrice(total)} ₽</strong></li></ul>`;
        }
    }

    function goToStep(step) {
        currentStep = step;
        steps.forEach(s => s.classList.toggle('active', parseInt(s.getAttribute('data-step'), 10) === currentStep));
        progressSteps.forEach(ps => ps.classList.toggle('active', parseInt(ps.getAttribute('data-step'), 10) <= currentStep));

        if (counterEl) {
            counterEl.textContent = `${String(currentStep).padStart(2, '0')} / ${String(totalSteps).padStart(2, '0')}`;
        }

        prevBtn.style.visibility = currentStep === 1 ? 'hidden' : 'visible';
        nextBtn.innerHTML = currentStep === totalSteps
            ? '<i class="fas fa-redo"></i> Пересчитать'
            : 'Далее <i class="fas fa-arrow-right"></i>';

        if (currentStep === 2) renderDetails();
        if (currentStep === totalSteps) calculate();
    }

    wizard.querySelectorAll('input[name="projectType"]').forEach(input => {
        input.addEventListener('change', () => {
            updateSelectedState();
            if (currentStep === 2) renderDetails();
            if (currentStep === totalSteps) calculate();
        });
    });

    wizard.addEventListener('change', e => {
        if (e.target.matches('input[name^="detail_"], input[name="addon"]')) {
            updateSelectedState();
            if (currentStep === totalSteps) calculate();
        }
    });

    prevBtn.addEventListener('click', () => {
        if (currentStep > 1) goToStep(currentStep - 1);
    });

    nextBtn.addEventListener('click', () => {
        if (currentStep < totalSteps) {
            goToStep(currentStep + 1);
        } else {
            goToStep(1);
        }
    });

    renderDetails();
    updateSelectedState();
    calculate();
}

// ========================================
// HERO PARTICLES
// ========================================
function initHeroParticles() {
    const canvas = document.querySelector('.hero-particles');
    if (!canvas) return;
    if (document.getElementById('heroSilk')) return;

    const ctx = canvas.getContext('2d');
    const hero = canvas.parentElement;
    let width, height;
    let particles = [];
    const particleCount = window.matchMedia('(pointer: coarse)').matches ? 60 : 120;
    const connectionDistance = 120;
    const maxConnections = 3;
    let animationId;

    function getColors() {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        return {
            dot: isLight ? 'rgba(11, 6, 20, 0.18)' : 'rgba(255, 255, 255, 0.45)',
            lineBase: isLight ? 'rgba(11, 6, 20, 0.08)' : 'rgba(255, 255, 255, 0.18)'
        };
    }

    function resize() {
        width = hero.offsetWidth;
        height = hero.offsetHeight;
        canvas.width = width * window.devicePixelRatio;
        canvas.height = height * window.devicePixelRatio;
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }

    function createParticles() {
        particles = [];
        for (let i = 0; i < particleCount; i++) {
            particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                radius: Math.random() * 1.5 + 1
            });
        }
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        const colors = getColors();

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;

            if (p.x < 0 || p.x > width) p.vx *= -1;
            if (p.y < 0 || p.y > height) p.vy *= -1;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = colors.dot;
            ctx.fill();
        }

        for (let i = 0; i < particles.length; i++) {
            let connections = 0;
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < connectionDistance && connections < maxConnections) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    const baseAlpha = parseFloat(colors.lineBase.match(/[\d.]+\)$/)[0]);
                    const alpha = baseAlpha * (1 - dist / connectionDistance);
                    ctx.strokeStyle = colors.lineBase.replace(/[\d.]+\)$/, `${alpha.toFixed(3)})`);
                    ctx.lineWidth = 0.8;
                    ctx.stroke();
                    connections++;
                }
            }
        }

        animationId = requestAnimationFrame(draw);
    }

    resize();
    createParticles();
    draw();

    window.addEventListener('resize', () => {
        resize();
        createParticles();
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            cancelAnimationFrame(animationId);
        } else {
            draw();
        }
    });
}

// ========================================
// HERO EASTER EGG
// ========================================
function initHeroEasterEgg() {
    const el = document.querySelector('.hero-desc-accent');
    if (!el) return;

    // Only on PC (fine pointer)
    if (!window.matchMedia('(pointer: fine)').matches) return;

    el.style.cursor = 'pointer';

    el.addEventListener('click', (e) => {
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        createGrandParticleBurst(centerX, centerY);

        el.style.transform = 'scale(1.08)';
        el.style.borderColor = 'var(--accent)';
        el.style.boxShadow = '0 0 30px var(--accent-glow)';
        setTimeout(() => {
            el.style.transform = '';
            el.style.borderColor = '';
            el.style.boxShadow = '';
        }, 350);
    });
}

function createParticleBurst(x, y) {
    const count = 28;
    const colors = ['#ffffff', '#5227ff', '#8a6fff', '#b3a3ff', '#ffffff'];

    for (let i = 0; i < count; i++) {
        const particle = document.createElement('span');
        particle.style.cssText = `
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            width: ${4 + Math.random() * 4}px;
            height: ${4 + Math.random() * 4}px;
            border-radius: 50%;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            pointer-events: none;
            z-index: 9999;
        `;
        document.body.appendChild(particle);

        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.6;
        const velocity = 90 + Math.random() * 140;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;

        particle.animate([
            { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
            { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`, opacity: 0 }
        ], {
            duration: 700 + Math.random() * 400,
            easing: 'cubic-bezier(0, .9, .57, 1)'
        }).onfinish = () => particle.remove();
    }
}

// ========================================
// CONFETTI BURST (easter egg)
// ========================================
function createGrandParticleBurst(x, y) {
    const count = 90;
    const colors = ['#ffffff', '#5227ff', '#8a6fff', '#b3a3ff', '#ffffff', '#7a5cff', '#a58fff', '#5227ff'];

    for (let i = 0; i < count; i++) {
        const confetti = document.createElement('span');
        const width = 6 + Math.random() * 8;
        const height = 10 + Math.random() * 12;
        const color = colors[Math.floor(Math.random() * colors.length)];
        const startRotation = Math.random() * 360;
        const endRotation = startRotation + 360 + Math.random() * 720;

        confetti.style.cssText = `
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            width: ${width}px;
            height: ${height}px;
            background: ${color};
            border-radius: 2px;
            pointer-events: none;
            z-index: 9999;
            transform: translate(-50%, -50%) rotate(${startRotation}deg);
        `;
        document.body.appendChild(confetti);

        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.8;
        const velocity = 80 + Math.random() * 220;
        const tx = Math.cos(angle) * velocity;
        const ty = Math.sin(angle) * velocity;
        const gravity = 180 + Math.random() * 250;
        const sway = (Math.random() - 0.5) * 120;

        const duration = 1400 + Math.random() * 1000;

        confetti.animate([
            {
                transform: `translate(-50%, -50%) rotate(${startRotation}deg)`,
                opacity: 1,
                offset: 0
            },
            {
                transform: `translate(calc(-50% + ${tx + sway}px), calc(-50% + ${ty}px)) rotate(${startRotation + 180}deg)`,
                opacity: 1,
                offset: 0.5
            },
            {
                transform: `translate(calc(-50% + ${tx + sway * 2}px), calc(-50% + ${ty + gravity}px)) rotate(${endRotation}deg)`,
                opacity: 0,
                offset: 1
            }
        ], {
            duration: duration,
            easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        }).onfinish = () => confetti.remove();
    }
}

// ========================================
// CONFETTI RAIN (form success)
// ========================================
function createConfettiRain() {
    const count = 180;
    const colors = ['#ffffff', '#5227ff', '#8a6fff', '#b3a3ff', '#ffffff', '#7a5cff', '#a58fff'];
    const width = window.innerWidth;
    const height = window.innerHeight;

    for (let i = 0; i < count; i++) {
        const confetti = document.createElement('span');
        const w = 6 + Math.random() * 8;
        const h = 10 + Math.random() * 14;
        const startX = Math.random() * width;
        const endX = startX + (Math.random() - 0.5) * 200;
        const rotation = Math.random() * 360;
        const endRotation = rotation + 360 + Math.random() * 720;
        const duration = 2000 + Math.random() * 1500;
        const delay = Math.random() * 3000;

        confetti.style.cssText = `
            position: fixed;
            left: ${startX}px;
            top: -20px;
            width: ${w}px;
            height: ${h}px;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            border-radius: 2px;
            pointer-events: none;
            z-index: 9999;
        `;
        document.body.appendChild(confetti);

        confetti.animate([
            { transform: `translate(0, 0) rotate(${rotation}deg)`, opacity: 1 },
            { transform: `translate(${endX - startX}px, ${height + 40}px) rotate(${endRotation}deg)`, opacity: 0 }
        ], {
            duration: duration,
            delay: delay,
            easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        }).onfinish = () => confetti.remove();
    }
}

// ========================================
// CALL BUTTON — reveal after hero
// ========================================
function initCallButtonReveal() {
    const call = document.querySelector('.call-button');
    const hero = document.querySelector('.hero, .works-hero');
    if (!call || !hero || !('IntersectionObserver' in window)) return;

    const setHidden = (hidden) => call.classList.toggle('call-button--behind-hero', hidden);

    // Hide before the observer's first callback so the button never flashes over the hero.
    setHidden(true);

    const observer = new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1];
        setHidden(entry.isIntersecting && entry.intersectionRatio >= 0.2);
    }, { threshold: [0, 0.2, 0.6, 1] });

    observer.observe(hero);
}

// ========================================
// WORKS CATALOG — search and filters
// ========================================
function initWorksFilter() {
    const grid = document.getElementById('worksGrid');
    const input = document.getElementById('worksSearch');
    if (!grid || !input) return;

    const cards = Array.from(grid.querySelectorAll('.works-card'));
    const filterButtons = Array.from(document.querySelectorAll('.works-filter'));
    const count = document.getElementById('worksCount');
    const reset = document.getElementById('worksReset');
    const clear = document.getElementById('worksSearchClear');
    const empty = document.getElementById('worksEmpty');
    const emptyReset = document.getElementById('worksEmptyReset');
    let category = 'all';

    const normalize = (value) => (value || '').toLowerCase().replace(/ё/g, 'е');
    const pluralize = (n) => {
        const mod10 = n % 10;
        const mod100 = n % 100;
        if (mod10 === 1 && mod100 !== 11) return n + ' проект';
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return n + ' проекта';
        return n + ' проектов';
    };

    const apply = () => {
        const query = normalize(input.value).trim();
        let shown = 0;

        cards.forEach((card) => {
            const matchesCategory = category === 'all' || card.dataset.category === category;
            const haystack = normalize(card.dataset.search || card.textContent);
            const matchesQuery = !query || haystack.includes(query);
            const visible = matchesCategory && matchesQuery;
            card.hidden = !visible;
            if (visible) shown += 1;
        });

        count.textContent = pluralize(shown);
        empty.hidden = shown !== 0;
        reset.hidden = !(query || category !== 'all') || shown === 0;
        clear.hidden = !query;
    };

    const setCategory = (next) => {
        category = next;
        filterButtons.forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.filter === category));
        });
        apply();
    };

    const resetAll = () => {
        input.value = '';
        setCategory('all');
        input.focus({ preventScroll: true });
    };

    input.addEventListener('input', apply);
    filterButtons.forEach((button) => {
        button.addEventListener('click', () => setCategory(button.dataset.filter));
    });
    reset?.addEventListener('click', resetAll);
    emptyReset?.addEventListener('click', resetAll);
    clear?.addEventListener('click', () => {
        input.value = '';
        apply();
        input.focus({ preventScroll: true });
    });

    apply();
}

// ========================================
// BUTTON PARTICLE EFFECTS (PC only)
// ========================================
function initButtonParticleEffects() {
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const buttons = document.querySelectorAll(`
        .btn,
        .call-button,
        button:not(.menu-toggle):not(.theme-toggle):not(.faq-question):not(.testimonial-toggle)
    `);

    buttons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            createParticleBurst(e.clientX, e.clientY);
        });
    });
}

