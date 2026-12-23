/* ASEE / 24x7 — plain JavaScript. No remote libraries or HTML injection. */
'use strict';

(function () {
    const body = document.body;
    const html = document.documentElement;
    const storageKey = 'asee24x7.siteLanguage';
    const supportedLanguages = ['mk', 'en'];
    const languageLinks = [...document.querySelectorAll('.lang-link')];
    const languageCurrent = document.getElementById('language-current');
    const languageMenu = document.querySelector('.language');
    const mobileButton = document.querySelector('.mobile');
    const nav = document.getElementById('nav');
    const home = document.getElementById('home');
    const pages = [...document.querySelectorAll('[data-page]')];
    const pageById = new Map(pages.map(page => [page.id, page]));
    const homeAnchors = new Set(['home', 'products', 'clients']);
    const downloadCards = new Map([...document.querySelectorAll('#downloads .usb-card')].map(card => [card.id, card]));
    const productCards = [...document.querySelectorAll('[data-product]')];
    const heroPanels = [...document.querySelectorAll('[data-hero]')];
    const heroImage = document.querySelector('.hero-visual img');
    // Only navigation disclosures close on outside clicks.
    const dropdowns = [...document.querySelectorAll('details.dropdown, details.language')];
    let activeRoute = 'home';
    let activeLanguage = 'mk';
    html.classList.add('js');

    // Persist only the language preference, with no expiry date.
    function setLanguage(lang, persist = true) {
        if (!supportedLanguages.includes(lang)) return;
        activeLanguage = lang;
        body.classList.remove('mk', 'en');
        body.classList.add(lang);
        html.lang = lang;
        languageCurrent.textContent = lang.toUpperCase();
        languageLinks.forEach(link => {
            const selected = link.dataset.lang === lang;
            link.classList.toggle('active', selected);
            link.setAttribute('aria-pressed', String(selected));
        });
        if (persist) {
            try { localStorage.setItem(storageKey, lang); } catch (_) { /* Storage may be blocked. */ }
        }
        updateTitle();
    }
    let savedLanguage;
    try { savedLanguage = localStorage.getItem(storageKey); } catch (_) { /* MK is the fallback. */ }
    setLanguage(supportedLanguages.includes(savedLanguage) ? savedLanguage : 'mk', false);
    languageLinks.forEach(link => link.addEventListener('click', () => {
        setLanguage(link.dataset.lang);
        languageMenu.open = false;
        languageMenu.querySelector('summary').focus();
    }));
    // Synchronise language across tabs of the same website.
    window.addEventListener('storage', event => {
        if (event.key === storageKey && supportedLanguages.includes(event.newValue)) {
            setLanguage(event.newValue, false);
        }
    });

    // Both languages share each native disclosure, so switching language preserves open topics.
    document.querySelectorAll('.popup-product').forEach(product => {
        const toggle = product.querySelector('.feature-toggle');
        const topics = [...product.querySelectorAll('details.feature-group')];
        if (!toggle || topics.length < 2) return;

        function updateToggle() {
            const allOpen = topics.every(topic => topic.open);
            toggle.querySelector('[data-expand]').hidden = allOpen;
            toggle.querySelector('[data-collapse]').hidden = !allOpen;
        }
        topics.forEach(topic => topic.addEventListener('toggle', updateToggle));
        toggle.addEventListener('click', () => {
            const expand = topics.some(topic => !topic.open);
            topics.forEach(topic => { topic.open = expand; });
            updateToggle();
        });
        updateToggle();
        toggle.hidden = false;
    });

    // Menu and dropdowns (mouse, keyboard and touch).
    function closeMobile() {
        nav.classList.remove('show');
        mobileButton.setAttribute('aria-expanded', 'false');
    }
    mobileButton.addEventListener('click', () => {
        const open = nav.classList.toggle('show');
        mobileButton.setAttribute('aria-expanded', String(open));
        if (!open) closeDropdowns();
    });
    function closeDropdowns(except) {
        dropdowns.forEach(menu => { if (menu !== except) menu.open = false; });
    }
    dropdowns.forEach(menu => menu.addEventListener('toggle', () => {
        if (menu.open) closeDropdowns(menu);
    }));
    document.addEventListener('click', event => {
        dropdowns.forEach(menu => { if (!menu.contains(event.target)) menu.open = false; });
    });
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const open = dropdowns.find(menu => menu.open);
        if (open) {
            open.open = false;
            open.querySelector('summary').focus();
        } else if (nav.classList.contains('show')) {
            closeMobile();
            mobileButton.focus();
        }
    });
    window.matchMedia('(min-width: 1001px)').addEventListener('change', closeMobile);

    // Keep the footer as the single source of the contact details in both languages.
    const contact = document.getElementById('contact');
    const contactContent = document.querySelector('.footer-bottom').cloneNode(true);
    contactContent.querySelector('.service-center strong').id = 'contact-title';
    contact.querySelector('.contact-panel').append(contactContent);
    let returnFocus = null;

    function openContact(trigger) {
        if (contact.open) return;
        returnFocus = nav.classList.contains('show') && trigger && nav.contains(trigger)
            ? mobileButton : trigger;
        closeDropdowns();
        closeMobile();
        html.style.setProperty('--contact-scrollbar', (window.innerWidth - html.clientWidth) + 'px');
        html.classList.add('contact-open');
        contact.showModal();
        contact.scrollTop = 0;
        contact.querySelector('.contacts').scrollTop = 0;
    }
    contact.querySelector('.contact-close').addEventListener('click', () => contact.close());
    // A click on the backdrop targets the dialog itself. Its content fills the panel.
    contact.addEventListener('click', event => {
        if (event.target === contact) contact.close();
    });
    contact.addEventListener('close', () => {
        if (contact.open) return;
        html.classList.remove('contact-open');
        html.style.removeProperty('--contact-scrollbar');
        if (location.hash === '#contact') {
            history.replaceState(history.state, '', location.href.split('#')[0]);
        }
        if (returnFocus) {
            const target = returnFocus.getClientRects().length ? returnFocus : mobileButton;
            target.focus({preventScroll: true});
            returnFocus = null;
        }
    });

    // Product cards select a hero. The Learn more link opens its full product section.
    function selectProduct(slug, animate = false) {
        if (!heroPanels.some(panel => panel.dataset.hero === slug)) return;
        heroPanels.forEach(panel => {
            const selected = panel.dataset.hero === slug;
            panel.hidden = !selected;
            panel.classList.toggle('is-selected', selected);
            panel.classList.remove('animate-in');
            if (selected && animate) {
                void panel.offsetWidth;
                panel.classList.add('animate-in');
            }
        });
        // Each product has one image in assets/img, shared with its detail page.
        const imagePath = pageById.get('product-' + slug)
            ?.querySelector('.banner-photo')?.getAttribute('src');
        if (heroImage && imagePath) {
            if (heroImage.getAttribute('src') !== imagePath) heroImage.setAttribute('src', imagePath);
            heroImage.classList.remove('animate-in');
            if (animate && motion() !== 'auto') {
                void heroImage.offsetWidth;
                heroImage.classList.add('animate-in');
            }
        }
        productCards.forEach(card => {
            const selected = card.dataset.product === slug;
            card.classList.toggle('active', selected);
            card.setAttribute('aria-pressed', String(selected));
        });
    }
    productCards.forEach(card => card.addEventListener('click', () => {
        selectProduct(card.dataset.product, true);
        window.scrollTo({top: 0, behavior: motion()});
    }));
    function motion() {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    }

    // Reveal animation with a fallback for browsers without IntersectionObserver.
    const revealSections = document.querySelectorAll('.reveal-section');
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (entry.isIntersecting) entry.target.classList.add('is-visible');
            });
        }, {threshold: 0.08});
        revealSections.forEach(section => observer.observe(section));
    } else {
        revealSections.forEach(section => section.classList.add('is-visible'));
    }

    // Hash routing works from index.html, any subfolder and static hosting.
    // Only known, pre-authored sections can be opened. No URL-derived HTML is inserted.
    function getRoute() {
        const id = location.hash.slice(1);
        return pageById.has(id) || downloadCards.has(id) || homeAnchors.has(id) ? id : 'home';
    }
    function updateTitle() {
        const page = pageById.get(downloadCards.has(activeRoute) ? 'downloads' : activeRoute);
        let heading = page && page.querySelector('h2');
        if (heading) heading = heading.querySelector('.' + activeLanguage) || heading;
        document.title = heading ? heading.textContent.trim() + ' | ASEE 24x7' : 'ASEE | 24x7';
    }
    function setActiveNavigation(route) {
        document.querySelectorAll('[data-nav] a, [data-nav] summary').forEach(item => {
            item.classList.remove('active');
            item.removeAttribute('aria-current');
        });
        let key = route;
        if (downloadCards.has(key)) key = 'downloads';
        if (key === 'products' || key === 'clients') key = 'home';
        document.querySelectorAll('[data-nav] a').forEach(link => {
            if (link.getAttribute('href') !== '#' + key) return;
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
            const dropdown = link.closest('.dropdown');
            if (dropdown) dropdown.querySelector('summary').classList.add('active');
        });
    }
    function openRoute(route, focusHeading = false, initial = false) {
        const card = downloadCards.get(route);
        const page = pageById.get(card ? 'downloads' : route);
        activeRoute = route;
        pages.forEach(section => {
            section.hidden = section !== page;
            if (section !== page) section.classList.remove('is-visible');
        });
        home.hidden = Boolean(page);
        if (route.startsWith('product-')) selectProduct(route.slice(8));
        closeDropdowns();
        closeMobile();
        setActiveNavigation(route);
        updateTitle();
        if (page) {
            page.classList.remove('is-visible');
            window.scrollTo({top: 0, behavior: 'instant'});
            requestAnimationFrame(() => requestAnimationFrame(() => page.classList.add('is-visible')));
            if (card) {
                card.focus({preventScroll: true});
                card.scrollIntoView({block: 'nearest', behavior: 'instant'});
            } else if (focusHeading) page.querySelector('h2')?.focus({preventScroll: true});
        } else if (route === 'home') {
            window.scrollTo({top: 0, behavior: initial ? 'instant' : motion()});
        } else {
            requestAnimationFrame(() => document.getElementById(route)?.scrollIntoView({behavior: initial ? 'instant' : motion()}));
        }
    }
    // Handle known local routes and retain native browser Back/Forward and deep links.
    document.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]');
        if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const route = link.getAttribute('href').slice(1);
        if (route === 'contact') {
            event.preventDefault();
            openContact(link);
            return;
        }
        if (!pageById.has(route) && !downloadCards.has(route) && !homeAnchors.has(route)) return;
        event.preventDefault();
        if (location.hash !== '#' + route) {
            try { history.pushState(null, '', '#' + route); } catch (_) { location.hash = route; }
        }
        openRoute(route, true);
    });
    // A bookmarked #contact link opens the same modal. Ordinary clicks keep the current URL.
    function syncRoute() {
        if (location.hash === '#contact') {
            openContact(null);
            return;
        }
        if (contact.open) {
            returnFocus = null;
            contact.close();
        }
        if (getRoute() !== activeRoute) openRoute(getRoute());
    }
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    openRoute(getRoute(), false, true);
    if (location.hash === '#contact') openContact(null);
})();
