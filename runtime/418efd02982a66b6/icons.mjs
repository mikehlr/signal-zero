const paths={
 lift:'M4 2h16v20H4Zm4 7 4-4 4 4m-4-4v8m-4 3 4 4 4-4',
 punch:'M5 13V9a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6l-4 6H9l-6-7a2 2 0 0 1 2-1Z',
 kick:'M6 3h7l-1 10 8 2 2 3-1 3H7l-3-4 3-6Z',
 jump:'m5 11 7-8 7 8M12 3v14M5 21h14',
 block:'m12 2 9 4-2 9-7 7-7-7-2-9Zm-5 9 4 4 6-7',
 special:'m13 2-9 12h7l-1 8L21 9h-8Z',
 play:'m8 4 13 8-13 8Z',
 story:'M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3Zm9 2v16',
 practice:'M5 22V3m0 1h15l-4 5 4 5H5',
 settings:'m10 2 4 0 1 4 4-1 2 3-3 3 3 3-2 4-4-1-1 4h-4l-1-4-4 1-2-4 3-3-3-3 2-3 4 1Z M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
 collection:'M4 3h16v18H4ZM8 7h8M8 11h8m-8 4h5',
 save:'M3 3h15l3 3v15H3Zm4 0v7h10V3M7 21v-7h10v7',
 load:'M3 8h7l2-3h9v15H3Zm9 3v6m-3-3 3 3 3-3',
 back:'m10 5-7 7 7 7M3 12h18',
 controls:'M7 7h10c5 0 8 11 4 12-2 0-4-4-5-4H8c-1 0-3 4-5 4-4-1-1-12 4-12Zm0 3v5m-2-3h5m6-1h1m2 3h1',
 shop:'M3 10h18l-2-7H5Zm2 0v12h14V10M9 22v-8h6v8M3 10c0 4 6 4 6 0 0 4 6 4 6 0 0 4 6 4 6 0',
 pickup:'M5 12h14v10H5Zm4 0V8h6v4M12 2v6m-4-3 4 4 4-4',
 talk:'M3 3h18v14h-9l-6 5v-5H3Zm4 5h10M7 12h6',
 coin:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm3 6h-5v4h4v4H9m3-10v12',
 heart:'M12 21 3 12C-3 4 7-1 12 6c5-7 15-2 9 6Z'
};
export function icon(name){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('game-icon');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');const path=document.createElementNS(ns,'path');path.setAttribute('d',paths[name]||paths.play);svg.append(path);return svg;}
