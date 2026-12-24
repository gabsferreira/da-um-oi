// O relógio do mundim aberto. Quem mora em outro fuso dorme e acorda na hora de lá.
let read = null;
export const setClock = fn => { read = fn; };
export const hourNow = () => (read ? read() : new Date().getHours());
// Hora de cama: a mesma janela do Fuso.asleep, em src/fuso.js.
export const bedtime = () => { const h = hourNow(); return h >= 23 || h < 6; };
