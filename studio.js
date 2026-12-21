const find = selector => document.querySelector(selector);
const menu = find('.toggle');
const track = find('.track');
track.append(track.firstElementChild.cloneNode(true), track.firstElementChild.cloneNode(true));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mascot = find('.mascot');
const tips = find('#tips');
const art = find('.art');

function toggleTips(open) {
  tips.hidden = !open;
  mascot.setAttribute('aria-expanded', String(open));
}

function sparkle() {
  if (reducedMotion.matches) return;
  for (let i = 0; i < 10; i++) {
    const star = document.createElement('i');
    star.className = 'spark burst';
    const angle = i * Math.PI / 5;
    star.style.left = 50 + 38 * Math.cos(angle) + '%';
    star.style.top = 50 + 38 * Math.sin(angle) + '%';
    art.append(star);
    const flight = star.animate([
      { transform: 'scale(0)' },
      { transform: 'scale(1)', offset: 0.25 },
      { transform: `translate(${Math.cos(angle)*55}px, ${Math.sin(angle)*55}px) rotate(140deg) scale(0)` }
    ], { duration: 750, easing: 'ease-out' });
    flight.onfinish = () => star.remove();
  }
}

mascot.onclick = () => {
  toggleTips(tips.hidden);
  if (!tips.hidden) {
    sparkle();
    tips.scrollIntoView({block:'nearest'});
  }
};
tips.querySelector('.close').onclick = () => {
  toggleTips(false);
  mascot.focus({preventScroll:true});
};
tips.querySelector('a').onclick = () => toggleTips(false);
document.addEventListener('click', event => {
  if (!art.contains(event.target)) toggleTips(false);
});
art.addEventListener('keydown', event => {
  if (event.key === 'Escape') tips.querySelector('.close').click();
});
art.addEventListener('focusout', event => {
  if (event.relatedTarget && !art.contains(event.relatedTarget)) toggleTips(false);
});

mascot.onpointermove = event => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
  const bounds = art.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  art.style.setProperty('--dx', x * 20 + 'px');
  art.style.setProperty('--dy', y * 16 + 'px');
  art.style.setProperty('--tilt', x * 6 + 'deg');
};
mascot.onpointerleave = () => {
  for (const key of ['--dx', '--dy', '--tilt']) art.style.removeProperty(key);
};

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    reveal.unobserve(entry.target);
    if (reducedMotion.matches) continue;
    entry.target.animate([
      { opacity: 0, transform: 'translateY(24px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 500, easing: 'ease-out' });
  }
});
document.querySelectorAll('.block h2, .block .pair, #portfolio p, details').forEach(node => reveal.observe(node));

function setMenu(open) {
  find('nav').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? '×' : '☰';
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') setMenu(false);
});

const contact = find('#contact');
const brief = find('#brief');
const copy = find('#copy');
const support = find('#support');
const mail = find('#mail');
const address = contact.querySelector('a').href;
function updateMail() {
  mail.href = address + '?subject=' + encodeURIComponent('Проект для Yumi Web') + '&body=' + encodeURIComponent(brief.value);
  copy.textContent = 'Копировать текст';
}
brief.oninput = updateMail;
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(brief.value);
    copy.textContent = 'Скопировано!';
  } catch {
    brief.select();
    copy.textContent = 'Текст выделен — скопируйте его';
  }
};
function estimate() {
  const booking = find('[name=plan]:checked').value === 'calendar';
  const cost = booking ? '19 900 ₽' : '14 900 ₽';
  const title = booking ? 'сайт с онлайн-записью' : 'сайт с заявками';
  const monthly = support.checked ? ' + 2 500 ₽/мес.' : '';
  const total = find('#total');
  const price = 'от ' + cost + monthly;
  if (total.textContent && total.textContent !== price && !reducedMotion.matches) {
    total.getAnimations().forEach(animation => animation.cancel());
    total.animate([
      { opacity: 0.4, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 300, easing: 'ease-out' });
  }
  total.textContent = price;
  find('#includes').textContent = 'Полнофункциональный сайт под ключ с мобильной версией и подключением домена. ' +
    (booking ? 'Клиенты сами выбирают время, а вы управляете записями в календаре.' : 'Покажем ваши услуги, цены и работы. Подключим форму для приёма заявок.') +
    (support.checked ? ' Поддержка включает проверку сайта и до часа правок в месяц.' : '');
  return 'Здравствуйте! Хочу обсудить ' + title + ' от ' + cost + monthly + '\n\nПомогите уточнить стоимость и сроки.\n\nМой бизнес — ';
}
find('fieldset').onchange = estimate;
find('[data-plan]').onclick = () => {
  find('[value=base]').checked = true;
  estimate();
};
estimate();
let lastTemplate = '';
document.querySelectorAll('[data-contact]').forEach(button => {
  button.onclick = () => {
    const template = estimate();
    if (!brief.value || brief.value.startsWith(lastTemplate)) {
      brief.value = template + brief.value.slice(lastTemplate.length);
    }
    lastTemplate = template;
    updateMail();
    contact.showModal();
  };
});
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
});

const day = find('#day');
const demo = find('#demo');
const times = ['10:00','10:30','11:00','11:30','12:00','12:30'];
const bookings = new Map();
function showSlots(newBooking) {
  const busy = bookings.get(day.value);
  const slots = find('#slots');
  const schedule = find('#schedule');
  slots.replaceChildren();
  schedule.replaceChildren();
  times.forEach(time => {
    const button = document.createElement('button');
    button.textContent = time;
    button.disabled = busy.has(time);
    button.onclick = () => {
      busy.add(time);
      showSlots(time);
    };
    slots.append(button);
    if (!busy.has(time)) return;
    const row = document.createElement('div');
    if (time === newBooking) row.className = 'new-booking';
    row.textContent = time + (time === '11:00' ? ' · По телефону' : ' · Онлайн');
    if (time !== '11:00') {
      const cancel = document.createElement('button');
      cancel.className = 'link';
      cancel.textContent = 'Отменить';
      cancel.onclick = () => {
        busy.delete(time);
        showSlots();
      };
      row.append(cancel);
    }
    schedule.append(row);
  });
}
day.onchange = () => showSlots();
function openDemo() {
  bookings.clear();
  day.replaceChildren();
  const date = new Date();
  for (let i = 0; i < 5; i++) {
    date.setDate(date.getDate() + 1);
    const label = date.toLocaleDateString('ru', {day:'numeric', month:'long', weekday:'short'});
    day.add(new Option(label, label));
    bookings.set(label, new Set(['11:00']));
  }
  showSlots();
  demo.showModal();
}
find('#try').onclick = openDemo;
find('#show-demo').onclick = () => {
  toggleTips(false);
  mascot.focus({preventScroll:true});
  openDemo();
};
find('#demo-price').onclick = () => {
  demo.close();
  find('[value=calendar]').checked = true;
  estimate();
  find('[value=calendar]').focus({preventScroll:true});
  find('#price').scrollIntoView();
};
