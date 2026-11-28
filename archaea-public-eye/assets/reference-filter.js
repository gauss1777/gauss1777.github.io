/* Filter the existing bibliography in place. Every source has a static HTML anchor. */
(() => {
  const form = document.getElementById('reference-search');
  const query = document.getElementById('reference-query');
  const clear = document.getElementById('reference-clear');
  const status = document.getElementById('reference-count');
  const sources = document.getElementById('sources');

  function normalize(value) {
    return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  }

  const groups = Array.from(sources.querySelectorAll('.reference-group'), section => {
    const indexItem = sources.querySelector('.reference-index a[href="#' + section.id + '"]').parentElement;
    const title = section.querySelector('h3').textContent;
    const records = Array.from(section.querySelectorAll('li.reference'), item => ({
      item,
      text: normalize(title + ' ' + item.textContent)
    }));
    return { section, indexItem, records };
  });
  const total = groups.reduce((sum, group) => sum + group.records.length, 0);

  function filterSources() {
    const words = normalize(query.value).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const group of groups) {
      let matches = 0;
      for (const record of group.records) {
        record.item.hidden = !words.every(word => record.text.includes(word));
        if (!record.item.hidden) matches++;
      }
      group.section.hidden = matches === 0;
      group.indexItem.hidden = matches === 0;
      count += matches;
    }
    clear.disabled = query.value.length === 0;
    if (!words.length) {
      status.textContent = total + ' sources';
    } else if (count === 0) {
      status.textContent = 'No sources found. Try another word or clear the search.';
    } else {
      status.textContent = count + ' of ' + total + ' sources';
    }
  }

  function reset() {
    query.value = '';
    filterSources();
  }

  function revealTarget(fragment) {
    if (!/^#(?:ref|source)-\d+/.test(fragment)) return;
    const target = document.getElementById(fragment.slice(1));
    if (target && target.closest('[hidden]')) {
      reset();
      target.scrollIntoView();
    }
  }

  form.addEventListener('submit', event => event.preventDefault());
  query.addEventListener('input', filterSources);
  clear.addEventListener('click', () => {
    reset();
    query.focus();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) revealTarget(link.hash);
  });
  window.addEventListener('hashchange', () => revealTarget(location.hash));

  filterSources();
  form.hidden = false;
})();
