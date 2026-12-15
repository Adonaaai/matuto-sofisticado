const header = document.querySelector('.header');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menuToggle = header.querySelector('.menu-toggle');
const navLinks = [...header.querySelectorAll('nav a')];
const sections = navLinks.map(link => document.querySelector(link.hash));
menuToggle.hidden = false;

function setMenu(open) {
    header.classList.toggle('expanded', open);
    menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.addEventListener('click', () => setMenu(!header.classList.contains('expanded')));
document.addEventListener('click', event => {
    if (!menuToggle.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
        setMenu(false);
        menuToggle.focus();
    }
});

let currentSection = 0;
function updateNav() {
    header.classList.toggle('at-top', window.scrollY < 8);
    const threshold = header.offsetHeight + 80;
    let active = 0;
    let latest = -Infinity;
    sections.forEach((section, index) => {
        const top = section.getBoundingClientRect().top;
        if (top <= threshold && top > latest) {
            latest = top;
            active = index;
        }
    });
    if (active !== currentSection) {
        navLinks[currentSection].removeAttribute('aria-current');
        navLinks[active].setAttribute('aria-current', 'location');
        currentSection = active;
    }
}
updateNav();
window.addEventListener('scroll', updateNav, { passive: true });
window.addEventListener('resize', () => {
    setMenu(false);
    updateNav();
});

function bindArrows(controls, move) {
    controls.hidden = false;
    controls.querySelector('.prev').addEventListener('click', () => move(-1));
    controls.querySelector('.next').addEventListener('click', () => move(1));
}

const portraits = document.querySelectorAll('#retratos img');
const heroControls = document.querySelector('.hero-controls');
let portraitIndex = 0;
bindArrows(heroControls, step => {
    portraitIndex = (portraitIndex + step + portraits.length) % portraits.length;
    portraits.forEach((photo, index) => {
        photo.classList.toggle('active', index === portraitIndex);
        photo.setAttribute('aria-hidden', String(index !== portraitIndex));
    });
    heroControls.querySelector('.current').textContent = String(portraitIndex + 1).padStart(2, '0');
    heroControls.style.setProperty('--position', `${100 * portraitIndex}%`);
});

// O portfólio continua com rolagem nativa por toque e teclado.
const portfolio = document.querySelector('#portfolio');
const workControls = document.querySelector('.work-controls');
function updateWorkControls() {
    workControls.querySelector('.prev').disabled = portfolio.scrollLeft < 1;
    workControls.querySelector('.next').disabled =
        portfolio.scrollWidth - portfolio.clientWidth - portfolio.scrollLeft < 1;
}
bindArrows(workControls, step => {
    const distance = portfolio.children[1].offsetLeft - portfolio.children[0].offsetLeft;
    portfolio.scrollBy({ left: distance * step });
});
portfolio.addEventListener('scroll', updateWorkControls, { passive: true });
window.addEventListener('resize', updateWorkControls);
updateWorkControls();

document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
});

const viewer = document.querySelector('#viewer');
const services = [...portfolio.querySelectorAll('.photo')];
const members = [...document.querySelectorAll('.member')];
let photos = services;
let photoIndex = 0;
function showPhoto(index) {
    photoIndex = (index + photos.length) % photos.length;
    const link = photos[photoIndex];
    const image = viewer.querySelector('img');
    const caption = viewer.querySelector('span');
    image.onload = () => {
        if (reducedMotion.matches || !viewer.open || !image.animate) return;
        const options = { duration: 360, easing: 'cubic-bezier(.22,.7,.24,1)' };
        image.animate([{ opacity: .45, transform: 'scale(1.02)' }, { opacity: 1, transform: 'none' }], options);
        caption.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], options);
    };
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    caption.textContent = (link.querySelector('strong') || link.nextElementSibling).textContent;
}
function openGallery(event, gallery, index) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || !viewer.showModal) return;
    event.preventDefault();
    photos = gallery;
    viewer.setAttribute('aria-label', gallery === members ? 'Retratos da nossa equipe' : 'Galeria do nosso trabalho');
    showPhoto(index);
    viewer.showModal();
}
services.forEach((link, index) => {
    link.addEventListener('click', event => openGallery(event, services, index));
});
bindArrows(viewer, step => showPhoto(photoIndex + step));
viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') showPhoto(photoIndex + 1);
    if (event.key === 'ArrowLeft') showPhoto(photoIndex - 1);
});

// Reutiliza os destinos publicados em cada unidade, inclusive nos programas.
const contact = document.querySelector('#contact');
const units = document.querySelectorAll('.locations article');
document.querySelectorAll('[data-contact]').forEach(trigger => {
    trigger.addEventListener('click', event => {
        if (!contact.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        const topic = trigger.dataset.contact;
        const message = topic === 'Agendar horário'
            ? 'Olá! Gostaria de agendar um horário.'
            : `Olá! Gostaria de saber como funciona o ${topic}.`;
        contact.querySelector('h2').textContent = topic;
        const choices = contact.querySelector('.choices');
        choices.replaceChildren();
        units.forEach(unit => {
            const link = unit.querySelector('.whatsapp').cloneNode(false);
            const name = unit.querySelector('h3').textContent;
            link.className = 'text-link';
            link.href += `?text=${encodeURIComponent(message)}`;
            link.append(unit.querySelector('.whatsapp svg').cloneNode(true), name,
                unit.querySelector('.text-link svg').cloneNode(true));
            choices.append(link);
        });
        contact.showModal();
    });
});

// Duas sequências idênticas permitem cruzar a emenda sem reposicionar o foco.
function setupTeam() {
    const frame = document.querySelector('.team-window');
    const track = frame.querySelector('.portraits');
    const controls = document.querySelector('.team-controls');
    const toggle = controls.querySelector('.autoplay');
    const count = members.length;
    members.forEach((member, index) => {
        member.dataset.index = index;
        const copy = member.cloneNode(true);
        copy.removeAttribute('href');
        copy.removeAttribute('aria-label');
        copy.setAttribute('aria-hidden', 'true');
        track.append(copy);
    });
    frame.classList.add('loop');
    frame.setAttribute('aria-roledescription', 'carrossel');
    frame.setAttribute('role', 'group');
    frame.setAttribute('aria-label', 'Retratos da equipe');

    // A posição em cartões, não em pixels, sobrevive à troca de largura.
    const wrap = value => (value % count + count) % count;
    let position = 0;
    let stride = 0;
    let visible = false;
    const msPerCard = 5500;
    let paused = reducedMotion.matches;
    let pointer = null;
    let dragged = false;
    let frameId, lastTime, slide;
    function draw(value) {
        position = wrap(value);
        track.style.transform = `translate3d(${-position * stride}px,0,0)`;
    }
    function tick(time) {
        const elapsed = Math.max(0, Math.min(time - lastTime, 64));
        lastTime = time;
        if (slide) {
            const t = Math.max(0, Math.min(1, (time - slide.start) / 400));
            draw(slide.from + (slide.to - slide.from) * (1 - (1 - t) ** 3));
            if (t === 1) {
                slide = null;
                sync();
                return;
            }
        } else {
            draw(position + elapsed / msPerCard);
        }
        frameId = requestAnimationFrame(tick);
    }
    function sync() {
        cancelAnimationFrame(frameId);
        if (!visible || document.hidden || pointer || document.querySelector('dialog[open]')) return;
        if (!slide && (paused || reducedMotion.matches)) return;
        lastTime = performance.now();
        frameId = requestAnimationFrame(tick);
    }
    function pause(value) {
        paused = value;
        toggle.classList.toggle('paused', paused);
        toggle.setAttribute('aria-label', paused ? 'Iniciar carrossel da equipe' : 'Pausar carrossel da equipe');
        sync();
    }
    function moveTo(to) {
        slide = null;
        if (reducedMotion.matches) draw(to);
        else slide = { from: position, to, start: performance.now() };
        sync();
    }
    bindArrows(controls, step => {
        const next = step > 0 ? Math.floor(position + .01) + 1 : Math.ceil(position - .01) - 1;
        moveTo(next);
    });
    toggle.addEventListener('click', () => {
        pause(!paused);
    });
    new ResizeObserver(() => {
        stride = members[1].getBoundingClientRect().left - members[0].getBoundingClientRect().left;
        draw(position);
    }).observe(frame);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
    }).observe(frame);
    document.addEventListener('visibilitychange', sync);
    document.querySelectorAll('dialog').forEach(dialog => {
        new MutationObserver(sync).observe(dialog, { attributes: true, attributeFilter: ['open'] });
    });
    reducedMotion.addEventListener('change', () => {
        slide = null;
        draw(Math.round(position));
        pause(reducedMotion.matches);
    });
    frame.addEventListener('focusin', event => {
        const index = members.indexOf(event.target);
        if (index < 0 || !event.target.matches(':focus-visible')) return;
        slide = null;
        pause(true);
        const slots = Math.round(frame.clientWidth / stride);
        draw(Math.max(0, Math.min(index, Math.max(index - slots + 1, Math.round(position)))));
    });
    frame.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const step = event.key === 'ArrowRight' ? 1 : -1;
        members[wrap(members.indexOf(event.target) + step)].focus({ preventScroll: true });
    });
    frame.addEventListener('dragstart', event => event.preventDefault());
    frame.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        pointer = { id: event.pointerId, x: event.clientX, start: position };
        dragged = false;
        slide = null;
        sync();
    });
    frame.addEventListener('pointermove', event => {
        if (pointer?.id !== event.pointerId) return;
        const distance = pointer.x - event.clientX;
        if (!dragged && Math.abs(distance) < 7) return;
        if (!dragged) {
            dragged = true;
            frame.setPointerCapture(event.pointerId);
            frame.classList.add('dragging');
        }
        draw(pointer.start + distance / stride);
    });
    function endDrag(event) {
        if (pointer?.id !== event.pointerId) return;
        pointer = null;
        frame.classList.remove('dragging');
        if (dragged && paused) moveTo(Math.round(position));
        else sync();
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    frame.addEventListener('click', event => {
        if (dragged && event.detail) return event.preventDefault();
        const card = event.target.closest('.member');
        if (card) openGallery(event, members, Number(card.dataset.index));
    });
}
if ('ResizeObserver' in window && 'IntersectionObserver' in window) setupTeam();

if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
        let order = 0;
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            if (entry.target.matches('.portfolio article, .locations article')) {
                entry.target.style.setProperty('--order', order++);
            }
            entry.target.classList.add('reveal');
            reveal.unobserve(entry.target);
        });
    });
    document.querySelectorAll(`
        .stats, .section h2, .section .eyebrow, .portfolio article, .localization,
        .locations, .locations article, .team-window, .about, .about img,
        .about p:not(.eyebrow), .programs p, .programs .text-link
    `).forEach(el => reveal.observe(el));
}
