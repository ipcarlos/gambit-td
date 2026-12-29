import { MAPS } from './game.js';
import { MAX_BYTES, hasProgress, hasCampaign, combine, readProgress, encode, decode } from './archive.js';

function campaign(row) {
  return row.campaign?.crowned ? 'Victoria' : row.campaign.n + '/' + row.campaign.goal;
}
function details(row, old) {
  const values = [];
  if (hasCampaign(row)) {
    const same = old && hasCampaign(old) && campaign(old) === campaign(row);
    values.push('Campaña ' + (old && hasCampaign(old) && !same ? campaign(old) + ' → ' : '') + campaign(row));
    if (same && !row.endless) values.push(row.campaign.gold + ' de oro');
  }
  if (row.endless) {
    values.push(
      'Infinito ' +
        (old?.endless && old.endless.n !== row.endless.n ? old.endless.n + ' → ' : '') +
        row.endless.n,
    );
    if (old?.endless?.n === row.endless.n && !hasCampaign(row))
      values.push(row.endless.hp + (row.endless.hp === 1 ? ' vida' : ' vidas'));
  } else if (row.victory && !row.campaign?.crowned) {
    values.push('Infinito abierto');
  }
  if (!values.length && row.best)
    values.push('Récord de ' + row.best + (row.best === 1 ? ' oleada' : ' oleadas'));
  return values.length ? values.join(' · ') : 'Sin empezar';
}
function slot(row, i, old, icon) {
  const tag = old ? 'label' : 'div';
  return `<${tag} class="slot-row">
    <span class="slot-art" data-world="${i}"><span class="world-board"></span></span>
    <span class="slot-name"><b>${MAPS[i].name}</b><small>${details(row, old)}</small></span>
    ${old ? `<input type="checkbox" checked value="${i}" data-import aria-label="Cargar ${MAPS[i].name}">` : row.stars ? `<span class="slot-stars">${row.stars} ${icon('crown')}</span>` : ''}
    </${tag}>`;
}
export class Backups {
  constructor(journal) {
    this.journal = journal;
    this.preview = null;
    this.earlier = false;
  }
  open(progress, earlier = false) {
    if (!progress.worlds.some(hasProgress)) return false;
    this.preview = progress;
    this.earlier = earlier;
    return true;
  }
  menu(game, { icon, close, relicIcon }) {
    const preview = this.preview,
      journal = this.journal;
    const fighting = game.phase === 'fight';
    const rows = (preview || journal).worlds
      .map((row, i) =>
        preview && !hasProgress(row) ? '' : slot(row, i, preview ? journal.worlds[i] : null, icon),
      )
      .join('');
    const subtitle = preview
      ? 'Elige los mundos que quieres cargar.'
      : fighting
        ? 'Se copiará el inicio de la oleada.'
        : 'Conserva tu progreso o llévalo a otro dispositivo.';
    const note = preview
      ? 'La copia sustituirá las partidas marcadas. Conservarás tus mejores récords y coronas.'
      : fighting
        ? 'Podrás abrir una copia entre oleadas.'
        : 'El archivo incluye las campañas y los infinitos. El reto diario se queda en este navegador.';
    const earlier =
      !fighting &&
      Array.isArray(journal.beforeImport?.worlds) &&
      journal.beforeImport.worlds.some(hasProgress);
    const buttons = preview
      ? `<button class="quiet" data-cmd="backups">Volver</button><button class="primary" data-cmd="applyCopy">${icon('check')} Cargar</button>`
      : `<button class="primary" data-cmd="exportCopy" ${journal.worlds.some(hasProgress) ? '' : 'disabled'}>${icon('download')} Descargar</button>
       <button class="quiet" data-cmd="openCopy" ${fighting ? 'disabled' : ''}>${icon('upload')} Abrir archivo</button>`;
    return `<div class="saves">
      ${close}
      <div class="save-cover">${relicIcon('coin')}<h2 id="modal-heading">${preview ? (this.earlier ? 'Copia anterior' : 'Cargar partidas') : 'Tus partidas'}</h2></div>
      <p class="save-lead">${subtitle}</p>
      <div class="slot-list">${rows}</div>
      <div class="save-actions">${buttons}</div>
      <p id="fileStatus" role="status">${note}</p>
      ${!preview && earlier ? '<button class="restore-link" data-cmd="priorCopy">Ver copia anterior</button>' : ''}
      <input id="savedFile" type="file" accept=".json,application/json" hidden tabindex="-1">
    </div>`;
  }
  download() {
    const blob = new Blob([encode(this.journal)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Gambit-TD-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
  }
  bind(modal, refresh) {
    const picker = modal.querySelector('#savedFile');
    const status = modal.querySelector('#fileStatus');
    const report = (message) => {
      status.classList.add('save-error');
      status.textContent = message;
    };
    const read = (progress) => {
      if (this.open(progress)) refresh();
      else report('La copia no contiene partidas.');
    };
    picker.addEventListener('change', async () => {
      const file = picker.files[0];
      picker.value = '';
      if (!file) return;
      if (file.size > MAX_BYTES) return report('Este archivo supera el límite de 1 MB.');
      try {
        const data = await file.text();
        if (picker.isConnected && !modal.inert) read(decode(data));
      } catch {
        report('No se pudo leer la copia. Elige un archivo JSON de Gambit TD.');
      }
    });
    const restore = modal.querySelector('[data-cmd=applyCopy]');
    const selected = () =>
      Array.from(modal.querySelectorAll('input[data-import]:checked'), (input) => Number(input.value));
    if (restore) {
      for (const check of modal.querySelectorAll('[data-import]'))
        check.addEventListener('change', () => {
          restore.disabled = !selected().length;
        });
    }
    this.act = (cmd) => {
      switch (cmd) {
        case 'openCopy':
          picker.click();
          break;
        case 'exportCopy':
          this.download();
          break;
        case 'priorCopy': {
          try {
            if (this.open(readProgress(this.journal.beforeImport), true)) refresh();
          } catch {
            report('No se pudo leer la copia anterior.');
          }
          break;
        }
        case 'applyCopy': {
          if (!this.preview || !selected().length) return;
          const next = combine(this.journal, this.preview, selected());
          if (!this.journal.replace(next))
            return report('No se pudo guardar la copia en el navegador. Tu partida sigue intacta.');
          return this.journal.load();
        }
      }
    };
  }
  clear() {
    this.act = null;
    this.preview = null;
  }
}
