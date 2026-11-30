/* =========================================================
   The Contemporary World: interactions
   ========================================================= */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header shadow + read progress + to-top ---------- */
  const header = $('#siteHeader');
  const progress = $('#readProgress');
  const toTop = $('#toTop');

  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle('is-scrolled', y > 12);

    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (max > 0 ? Math.min(100, (y / max) * 100) : 0) + '%';

    if (toTop) toTop.classList.toggle('is-visible', y > 700);
    updateActiveSection(y);
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => { onScroll(); ticking = false; });
      ticking = true;
    }
  }, { passive: true });

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Mobile navigation ---------- */
  const navToggle = $('#navToggle');
  const nav = $('#primaryNav');

  function closeNav() {
    if (!nav || !navToggle) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }

  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $$('a', nav).forEach((a) => a.addEventListener('click', closeNav));
    window.addEventListener('resize', () => { if (window.innerWidth > 980) closeNav(); });
  }

  /* ---------- Sections dropdown ---------- */
  const trigger = $('#sectionTrigger');
  const hasMenu = trigger ? trigger.closest('.nav__has-menu') : null;

  function closeMenu() {
    if (!hasMenu || !trigger) return;
    hasMenu.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
  }

  if (trigger && hasMenu) {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = hasMenu.classList.toggle('is-open');
      trigger.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!hasMenu.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    $$('a', hasMenu).forEach((a) => a.addEventListener('click', closeMenu));
  }

  /* ---------- Active section + breadcrumb ---------- */
  const sections = $$('[data-section]');
  const crumb = $('#crumbCurrent');
  const navLinks = $$('[data-nav]');
  const contentSections = ['economy', 'governance', 'divide', 'asia', 'religion', 'demography', 'sustainability'];
  const menuLinks = $$('#sectionMenu a');

  function updateActiveSection(y) {
    if (!sections.length) return;
    const offset = (header ? header.offsetHeight : 78) + 60;
    let current = 'home';

    for (const s of sections) {
      const top = s.getBoundingClientRect().top + y;
      if (y + offset >= top) current = s.dataset.section;
      else break;
    }

    // near top of page -> home
    const intro = document.getElementById('introduction');
    if (intro && y + offset < intro.getBoundingClientRect().top + y) current = 'home';

    if (crumb) {
      let label = 'Overview';
      if (current !== 'home') {
        const el = sections.find((s) => s.dataset.section === current);
        label = el ? el.dataset.title : 'Overview';
      }
      if (crumb.textContent !== label) crumb.textContent = label;
    }

    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.nav === current);
    });

    const isSection = contentSections.includes(current);
    if (trigger) trigger.classList.toggle('is-active', isSection);
    menuLinks.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === '#' + current);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !prefersReduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          $$('.chart', entry.target).forEach((c) => c.classList.add('is-in'));
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
    $$('.chart').forEach((c) => c.classList.add('is-in'));
  }

  /* ---------- Counters ---------- */
  function animateCount(el) {
    const target = parseFloat(el.dataset.count || '0');
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const duration = 1400;

    if (prefersReduced) {
      el.textContent = target.toFixed(decimals) + suffix;
      return;
    }

    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const value = target * eased;
      el.textContent = value.toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(frame);
      else el.textContent = target.toFixed(decimals) + suffix;
    }
    requestAnimationFrame(frame);
  }

  const counters = $$('.count');
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- Timeline ---------- */
  const timeline = $('#timeline');
  if (timeline) {
    const tabs = $$('.tl', timeline);
    const panels = $$('.timeline__content', timeline);

    function selectTab(index, focus) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (active && focus) tab.focus();
      });
      panels.forEach((p, i) => p.classList.toggle('is-active', i === index));
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectTab(i));
      tab.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) { e.preventDefault(); selectTab(next, true); }
      });
    });
    selectTab(0);
  }

  /* ---------- SDG explorer ---------- */
  const sdgData = [
    { n: 1, name: 'No Poverty', status: 'Improving', desc: 'Growth and social protection have cut poverty, but inflation and climate shocks threaten recent gains.' },
    { n: 2, name: 'Zero Hunger', status: 'Needs acceleration', desc: 'Food insecurity and child stunting persist; agricultural productivity and nutrition need faster progress.' },
    { n: 3, name: 'Good Health and Well-Being', status: 'Improving', desc: 'Maternal and child health improved, though financing and access remain uneven across regions.' },
    { n: 4, name: 'Quality Education', status: 'Needs acceleration', desc: 'Enrollment is high, but learning outcomes and the digital divide hold back quality education.' },
    { n: 5, name: 'Gender Equality', status: 'Improving', desc: 'More women lead in education and business, yet wage gaps and violence persist.' },
    { n: 6, name: 'Clean Water and Sanitation', status: 'Mixed', desc: 'Access to safe water is broad, but sanitation and wastewater treatment lag in many areas.' },
    { n: 7, name: 'Affordable and Clean Energy', status: 'Mixed', desc: 'Electrification is high, but affordability and the shift to clean energy remain challenges.' },
    { n: 8, name: 'Decent Work and Economic Growth', status: 'Needs acceleration', desc: 'Job creation is steady; informality and vulnerable work still limit decent employment.' },
    { n: 9, name: 'Industry, Innovation and Infrastructure', status: 'Mixed', desc: 'Infrastructure and digital services are expanding; research and industrial upgrading remain thin.' },
    { n: 10, name: 'Reduced Inequalities', status: 'Needs acceleration', desc: 'Regional and income inequality remain substantial, and social mobility is limited.' },
    { n: 11, name: 'Sustainable Cities and Communities', status: 'Mixed', desc: 'Rapid urbanization strains housing, transport, and disaster resilience in metropolitan areas.' },
    { n: 12, name: 'Responsible Consumption and Production', status: 'Mixed', desc: 'Waste and consumption pressures grow with income; circular practices are still emerging.' },
    { n: 13, name: 'Climate Action', status: 'Needs acceleration', desc: 'The Philippines is among the most climate-exposed nations; adaptation finance is critical.' },
    { n: 14, name: 'Life Below Water', status: 'Needs acceleration', desc: 'Overfishing, plastic pollution, and reef degradation threaten marine livelihoods.' },
    { n: 15, name: 'Life on Land', status: 'Mixed', desc: 'Deforestation and biodiversity loss continue, though reforestation efforts are underway.' },
    { n: 16, name: 'Peace, Justice and Strong Institutions', status: 'Needs acceleration', desc: 'Institutions are strengthening, but judicial speed, corruption, and conflict persist.' },
    { n: 17, name: 'Partnerships for the Goals', status: 'Improving', desc: 'Partnerships and data systems are improving, yet financing for the Goals remains a gap.' }
  ];

  const grid = $('#sdgGrid');
  const detail = $('#sdgDetail');

  if (grid && detail) {
    sdgData.forEach((goal) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sdg-tile';
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Goal ' + goal.n + ': ' + goal.name);
      btn.innerHTML =
        '<span class="sdg-tile__num">' + goal.n + '</span>' +
        '<span class="sdg-tile__name">' + goal.name + '</span>';
      btn.addEventListener('click', () => selectGoal(goal, btn));
      grid.appendChild(btn);
    });

    function selectGoal(goal, btn) {
      $$('.sdg-tile', grid).forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');

      detail.innerHTML =
        '<div class="sdg-detail__head">' +
          '<span class="sdg-detail__num">' + goal.n + '</span>' +
          '<div><h3>' + goal.name + '</h3>' +
          '<p class="sdg-detail__status">' + goal.status + '</p></div>' +
        '</div>' +
        '<p class="sdg-detail__body">' + goal.desc + '</p>';
    }

    const firstTile = $('.sdg-tile', grid);
    if (firstTile) selectGoal(sdgData[0], firstTile);
  }

  /* ---------- Quiz ---------- */
  const questions = [
    {
      q: 'Which statement best describes globalization?',
      options: ['The growth of cross-border connections among people, economies, and cultures', 'The end of national governments', 'Trade between neighboring cities only', 'A single international organization'],
      answer: 0,
      why: 'Globalization widens and accelerates connections across borders through trade, migration, culture, technology, and institutions.'
    },
    {
      q: 'Which is an example of gender inequality in the global economy?',
      options: ['Equal pay and shared care responsibilities', 'Women concentrated in lower-paid care work and carrying more unpaid care', 'Every worker having the same access to promotion', 'Businesses trading across borders'],
      answer: 1,
      why: 'Gender and Society examines how labor markets and unpaid care are shaped by unequal opportunities and expectations.'
    },
    {
      q: 'Why is women’s representation in governance important?',
      options: ['It removes the need for elections', 'It ensures international institutions control national policy', 'It supports equal participation in decisions that affect society', 'It replaces cooperation between states'],
      answer: 2,
      why: 'Inclusive representation gives women equal voice in public decisions and helps institutions reflect the people they serve.'
    },
    {
      q: 'Which trend is part of current global demographic change?',
      options: ['All countries have the same age structure', 'Population growth, fertility, and aging patterns differ by region', 'Migration has ended', 'Mortality rates no longer vary'],
      answer: 1,
      why: 'Global population growth continues, but fertility and age structures differ substantially across countries and regions.'
    },
    {
      q: 'What is the central aim of SDG 5?',
      options: ['Affordable and clean energy', 'Gender equality and the empowerment of women and girls', 'Sustainable cities and communities', 'Decent work and economic growth'],
      answer: 1,
      why: 'SDG 5 calls for gender equality and the empowerment of all women and girls.'
    },
    {
      q: 'Which organization did the Philippines help found in 1967?',
      options: ['ASEAN', 'APEC', 'World Trade Organization', 'United Nations'],
      answer: 0,
      why: 'ASEAN was established by the Bangkok Declaration in 1967, with the Philippines as a founding member.'
    },
    {
      q: 'The largest single source of foreign exchange from the Filipino diaspora is:',
      options: ['Foreign direct investment', 'Overseas remittances', 'Tourism receipts', 'Electronics exports'],
      answer: 1,
      why: 'Personal remittances from overseas Filipinos total roughly US$38 billion a year, among the highest in the world relative to GDP.'
    },
    {
      q: 'The North–South divide mainly describes:',
      options: ['A geographic border between hemispheres', 'Unequal development and power between wealthy and developing regions', 'A single trade agreement', 'A religious conflict'],
      answer: 1,
      why: 'It is a shorthand for structural inequality in wealth, health, education, and influence, not a literal border.'
    },
    {
      q: 'Christianity reached the Philippines in 1521 through:',
      options: ['Portuguese traders', 'Spanish colonization and missionaries', 'American rule', 'Arab merchants'],
      answer: 1,
      why: 'Spanish expeditions and missionaries introduced Catholicism, which became the dominant faith.'
    },
    {
      q: 'RCEP is best described as:',
      options: ['A UN peacekeeping mission', 'A regional free-trade agreement', 'A climate treaty', 'A military alliance'],
      answer: 1,
      why: 'The Regional Comprehensive Economic Partnership, in force since 2022, links 15 Asia-Pacific economies.'
    },
    {
      q: 'The Philippines\u2019 total fertility rate today is approximately:',
      options: ['4.5 children per woman', '3.3 children per woman', '1.9 children per woman', '0.9 children per woman'],
      answer: 2,
      why: 'Fertility has fallen below the replacement level of about 2.1, down from roughly 3.3 in the 1990s.'
    },
    {
      q: 'Which UN body has primary responsibility for international peace and security?',
      options: ['General Assembly', 'Security Council', 'Economic and Social Council', 'Secretariat'],
      answer: 1,
      why: 'The Security Council holds the primary mandate for maintaining international peace and security.'
    },
    {
      q: 'The 17 Sustainable Development Goals were adopted in:',
      options: ['2000', '2015', '2020', '1995'],
      answer: 1,
      why: 'All UN member states adopted the 2030 Agenda and its 17 Goals in 2015.'
    }
  ];

  const quiz = $('#quiz');
  if (quiz) {
    const qEl = $('#quizQuestion');
    const optsEl = $('#quizOptions');
    const fbEl = $('#quizFeedback');
    const nextBtn = $('#quizNext');
    const progressEl = $('#quizProgress');
    const scoreEl = $('#quizScore');
    const questionTotal = $('#questionTotal');
    const stage = $('#quizStage');
    const result = $('#quizResult');
    const finalScore = $('#finalScore');
    const headline = $('#resultHeadline');
    const resultText = $('#resultText');
    const restart = $('#quizRestart');

    let index = 0;
    let score = 0;
    let answered = false;
    if (questionTotal) questionTotal.textContent = questions.length;

    function render() {
      answered = false;
      const item = questions[index];
      progressEl.textContent = 'Question ' + (index + 1) + ' of ' + questions.length;
      scoreEl.textContent = 'Score ' + score;
      qEl.textContent = item.q;
      fbEl.innerHTML = '';
      nextBtn.hidden = true;
      nextBtn.innerHTML = (index === questions.length - 1 ? 'See results' : 'Next question') + ' <svg><use href="#i-arrow"/></svg>';
      optsEl.innerHTML = '';

      item.options.forEach((text, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz__option';
        btn.innerHTML = '<span class="k">' + String.fromCharCode(65 + i) + '</span><span>' + text + '</span>';
        btn.addEventListener('click', () => choose(i, btn));
        optsEl.appendChild(btn);
      });
    }

    function choose(i, btn) {
      if (answered) return;
      answered = true;
      const item = questions[index];
      const buttons = $$('.quiz__option', optsEl);
      buttons.forEach((b) => { b.disabled = true; });

      const correct = i === item.answer;
      if (correct) {
        score += 1;
        btn.classList.add('is-correct');
        fbEl.innerHTML = '<strong>Correct.</strong> ' + item.why;
      } else {
        btn.classList.add('is-wrong');
        buttons[item.answer].classList.add('is-correct');
        fbEl.innerHTML = '<strong>Not quite.</strong> ' + item.why;
      }
      scoreEl.textContent = 'Score ' + score;
      nextBtn.hidden = false;
      nextBtn.focus({ preventScroll: true });
    }

    nextBtn.addEventListener('click', () => {
      if (index < questions.length - 1) {
        index += 1;
        render();
      } else {
        showResult();
      }
    });

    function showResult() {
      stage.hidden = true;
      result.hidden = false;
      finalScore.textContent = score;
      let h, t;
      if (score === questions.length) { h = 'Flawless.'; t = 'You have a sharp grasp of globalization and the Philippines.'; }
      else if (score >= Math.ceil(questions.length * 0.75)) { h = 'Well done.'; t = 'A strong understanding. Revisit the sections to close the gaps.'; }
      else if (score >= Math.ceil(questions.length * 0.5)) { h = 'A solid start.'; t = 'You are on the right track. Explore the sections and try again.'; }
      else { h = 'Worth another read.'; t = 'The story is rich. Start with the introduction and work through each section.'; }
      headline.textContent = h;
      resultText.textContent = t + ' You scored ' + score + ' of ' + questions.length + '.';
    }

    restart.addEventListener('click', () => {
      index = 0;
      score = 0;
      result.hidden = true;
      stage.hidden = false;
      render();
      quiz.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
    });

    render();
  }

  /* ---------- Init ---------- */
  onScroll();
})();
