// Iconos pixel art dibujados como SVG de rectángulos (nítidos a cualquier tamaño, sin suavizado).
const PAL = { k: '#5a1040', p: '#ff8cc6', P: '#e0218a', w: '#ffffff', l: '#c9a0ff', L: '#9b6ee8', y: '#ffd84a', Y: '#e0a800', b: '#6aa0ff', B: '#3d63c9', g: '#d9c3d2', G: '#9e8496', r: '#ff5a8a', s: '#ffe0ef', c: '#8fe3ff', n: '#b07a4a' };
const ICONS = {
  cam: ['............','...kkkkk....','..kpppppk...','.kkkkkkkkkk.','kwwpppppppyk','kpppkkkkpppk','kppkwwcckppk','kppkwbbckppk','kpppkkkkpppk','kPPPPPPPPPPk','.kkkkkkkkkk.','............'],
  heart: [
    '............', '..kk....kk..', '.kPPk..kppk.', 'kPwPPkkPPPPk', 'kPPPPPPPPPPk', 'kPPPPPPPPPPk',
    '.kPPPPPPPPk.', '..kPPPPPPk..', '...kPPPPk...', '....kPPk....', '.....kk.....', '............'],
  star: [
    '.....kk.....', '....kyyk....', '....kyyk....', 'kkkkkyykkkkk', 'kyyyywyyyyyk', '.kyyyyyyyyk.',
    '..kyyyyyyk..', '..kyyyyyyk..', '.kyyykkyyyk.', '.kyyk..kyyk.', 'kyk......kyk', 'kk........kk'],
  folder: [
    '............', '.kkkk.......', 'kyyyyk......', 'kyyyykkkkkk.', 'kyyyyyyyyyyk', 'kYYYYYYYYYYk',
    'kyyyyyyyyyyk', 'kyyyyyyyyyyk', 'kyyyyyyyyyyk', 'kyyyyyyyyyyk', '.kkkkkkkkkk.', '............'],
  bow: [
    '............', 'kk........kk', 'kPk......kPk', 'kPPk.kk.kPPk', 'kPwPkPPkPPPk', 'kPPPPPPPPPPk',
    'kPPPkPPkPPPk', 'kPPk.kk.kPPk', 'kPk..kk..kPk', 'kk..kPPk..kk', '...kPk.kPk..', '...kk...kk..'],
  hanger: [
    '.....kk.....', '....k..k....', '.......k....', '......k.....', '.....kk.....', '....kPPk....',
    '...kPPPPk...', '..kPPPPPPk..', '.kPPPPPPPPk.', 'kPPPPPPPPPPk', 'kkkkkkkkkkkk', '............'],
  text: [
    'kkkkkkkkkk..', 'kwwwwwwwwkk.', 'kwkkkkkkwkwk', 'kwwwwwwwwkkk', 'kwkkkkwwwwwk', 'kwwwwwwwwwwk',
    'kwkkkkkkkkwk', 'kwwwwwwwwwwk', 'kwkkkkkwPwwk', 'kwwwwwwPPPwk', 'kwwwwwwwPwwk', 'kkkkkkkkkkkk'],
  sewing: [
    '............', '.kkkkkkkkk..', 'kPPPPPPPPPk.', 'kPwwkkkkkPk.', 'kPPk....kPk.', 'kPPk....kPk.',
    'kPPk....kkk.', 'kPPk.....k..', 'kPPkkkkkkkkk', 'kPPPPPPPPPPk', 'kGGGGGGGGGGk', 'kkkkkkkkkkkk'],
  computer: [
    'kkkkkkkkkkkk', 'kggggggggggk', 'kgccccccccgk', 'kgcPcccPccgk', 'kgcPPPPPccgk', 'kgccPPPcccgk',
    'kgcccPccccgk', 'kggggggggggk', 'kkkkkkkkkkkk', '...kGGGGk...', '.kkkkkkkkkk.', 'kgggggggggk.'],
  gear: [
    '.....kk.....', '..kk.kk.kk..', '..kLkLLkLk..', '...kLLLLk...', 'kkkLLkkLLkkk', 'kLLLk..kLLLk',
    'kLLLk..kLLLk', 'kkkLLkkLLkkk', '...kLLLLk...', '..kLkLLkLk..', '..kk.kk.kk..', '.....kk.....'],
  bluetooth: [
    '....kkkk....', '...kBBBBk...', '..kBBwkBBk..', '.kBBBwwkBBk.', '.kBwBwkwBBk.', '.kBBwwwBBBk.',
    '.kBBwwwBBBk.', '.kBwBwkwBBk.', '.kBBBwwkBBk.', '..kBBwkBBk..', '...kBBBBk...', '....kkkk....'],
  sparkle: [
    '.....k......', '....kwk.....', '....kwk.....', '..kkkwkkk...', '.kwwwwwwwk..', '..kkkwkkk...',
    '....kwk..k..', '....kwk.kwk.', '.....k...k..', '............', '............', '............'],
  dice: [
    '............', '.kkkkkkkkkk.', '.kwwwwwwwwk.', '.kwPwwwwPwk.', '.kwwwwwwwwk.', '.kwwwPPwwwk.',
    '.kwwwPPwwwk.', '.kwwwwwwwwk.', '.kwPwwwwPwk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.', '............'],
  disk: [
    'kkkkkkkkkkk.', 'kBBwwwwwBBkk', 'kBBwwwwwBBBk', 'kBBwwwwwBBBk', 'kBBBBBBBBBBk', 'kBBBBBBBBBBk',
    'kBkkkkkkkkBk', 'kBkwwwwwwkBk', 'kBkwwwwwwkBk', 'kBkwwwwwwkBk', 'kBkwwwwwwkBk', 'kkkkkkkkkkkk'],
  undo: [
    '............', '...kk.......', '..kPk.......', '.kPPkkkkkk..', 'kPPPPPPPPPk.', '.kPPkkkkkPPk',
    '..kPk....kPk', '...kk....kPk', '.........kPk', '......kkkPPk', '......kPPPk.', '......kkkk..'],
  send: [
    '............', 'kk..........', 'kPkk........', 'kPPPkk......', 'kPPPPPkk....', 'kPwwwwwwkk..',
    'kPPPPPkk....', 'kPPPkk......', 'kPkk........', 'kk..........', '............', '............'],
  top: ['............', '..kk....kk..', '.kPPk..kPPk.', '.kPPPkkPPPk.', '..kPPPPPPk..', '..kPPwPPPk..', '..kPPPPPPk..', '..kPPPPPPk..', '..kPPPPPPk..', '..kkkkkkkk..', '............', '............'],
  pants: ['..kkkkkkkk..', '..kBBBBBBk..', '..kBBBBBBk..', '..kBBkkBBk..', '..kBBk.kBk..', '..kBBk.kBk..', '..kBk..kBk..', '..kBk..kBk..', '..kBk..kBk..', '.kBBk..kBBk.', '.kkkk..kkkk.', '............'],
  shoe: ['............', '............', '............', '..kk........', '..kPk.......', '..kPPk......', '..kPPPkkkk..', '..kPPPPPPPk.', '.kPPPPPPPPPk', '.kkkkkkkkkkk', '............', '............'],
  jacket: ['............', '...kk..kk...', '..kPPkkPPk..', '.kPPPkkPPPk.', 'kPPPPkkPPPPk', 'kPkPPkkPPkPk', 'kPkPPkkPPkPk', 'kPkPPkkPPkPk', 'kkkPPkkPPkkk', '..kPPkkPPk..', '..kkkkkkkk..', '............'],
  close: ['............', '.kk......kk.', '.kwk....kwk.', '..kwk..kwk..', '...kwkkwk...', '....kwwk....', '....kwwk....', '...kwkkwk...', '..kwk..kwk..', '.kwk....kwk.', '.kk......kk.', '............'],
};
export function icon(name, px = 2, title = '') {
  const rows = ICONS[name] || ICONS.heart; const h = rows.length, w = rows[0].length;
  let r = '';
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`; }));
  return `<svg class="px-icon" viewBox="0 0 ${w} ${h}" width="${w * px}" height="${h * px}" shape-rendering="crispEdges" aria-hidden="${title ? 'false' : 'true'}" role="img">${title ? `<title>${title}</title>` : ''}${r}</svg>`;
}
