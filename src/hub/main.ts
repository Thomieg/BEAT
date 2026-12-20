import '../shared';
import './hub.css';

// Show each game's best score (the games save it under their own localStorage prefix).
for (const el of document.querySelectorAll<HTMLElement>('.best')) {
  let best = 0;
  try {
    best = Number(JSON.parse(localStorage.getItem(el.dataset.key ?? '') ?? '0')) || 0;
  } catch {
    best = 0;
  }
  if (best > 0) el.innerHTML = `<small>Best</small>${best}`;
}

