// The printed page is the single source of truth. The shell reads its files from it.
const txt = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
const list = (el, sel) => [...el.querySelectorAll(sel)].map(txt);
export function readContent(doc = document) {
  const $ = s => doc.querySelector(s);
  return {
    name: 'Prakyath Tejsundar',
    intro: txt($('[data-f=intro]')), about: list($('#about'), '[data-f=about]'),
    school: txt($('[data-f=school]')), degree: txt($('[data-f=degree]')), years: txt($('[data-f=years]')), cgpa: txt($('[data-f=cgpa]')), place: txt($('[data-f=place]')),
    awardTitle: txt($('[data-f=award-title]')), award: txt($('[data-f=award]')),
    interests: list($('[data-f=interests]'), 'li'), open: txt($('[data-f=open]')), hello: txt($('[data-f=hello]')),
    skills: [...doc.querySelectorAll('[data-skill]')].map(e => ({ id: e.dataset.skill, name: txt(e.querySelector('h3')), items: list(e, 'li') })),
    projects: [...doc.querySelectorAll('[data-project]')].map(e => ({
      id: e.dataset.project, name: txt(e.querySelector('h3')), tag: txt(e.querySelector('.tag')), desc: txt(e.querySelector('.desc')),
      tech: list(e, '.tech li'), url: e.querySelector('a').href
    })),
    email: 'prakyath238@gmail.com', github: 'https://github.com/praky826', linkedin: 'https://linkedin.com/in/prakyath-tejsundar-4451573ab'
  };
}
