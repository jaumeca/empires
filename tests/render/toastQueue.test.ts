import { describe, expect, it } from 'vitest';
import { ToastQueue, type Floating } from '../../src/ui/notifications';

/** UX (D-170): one floating notice at a time; the rest wait (important first) or go to the tray. */
const n = (text: string, level: Floating['level'] = 'info'): Floating => ({ text, level });

describe('ToastQueue', () => {
  it('shows the first notice and makes the next ones wait their turn', () => {
    const q = new ToastQueue();
    expect(q.offer(n('a'))).toBe('show');
    expect(q.offer(n('b'))).toBe('queued');
    expect(q.offer(n('c'))).toBe('queued');
    expect(q.showing?.text).toBe('a');
    expect(q.next()?.text).toBe('b');
    expect(q.next()?.text).toBe('c');
    expect(q.next()).toBeNull();
    expect(q.showing).toBeNull();
  });

  it('never shows more than one at a time, and the line is short', () => {
    const q = new ToastQueue();
    const offers = ['a', 'b', 'c', 'd', 'e', 'f'].map((t) => q.offer(n(t)));
    expect(offers.filter((o) => o === 'show')).toHaveLength(1);
    expect(q.waiting).toHaveLength(ToastQueue.MAX_WAITING);
    expect(offers.slice(1 + ToastQueue.MAX_WAITING)).toEqual(['tray', 'tray']);
  });

  it('a secondary notice is shown only when nothing else is: otherwise it goes straight to the tray', () => {
    const q = new ToastQueue();
    expect(q.offer(n('tap', 'secondary'))).toBe('show');
    expect(q.offer(n('other', 'secondary'))).toBe('tray');
    expect(q.waiting).toHaveLength(0);
  });

  it('important notices go ahead of the others, and push out an info one when the line is full', () => {
    const q = new ToastQueue();
    q.offer(n('now'));
    q.offer(n('i1'));
    q.offer(n('i2'));
    q.offer(n('i3'));
    expect(q.offer(n('alarm', 'important'))).toBe('queued');
    expect(q.waiting.map((x) => x.text)).toEqual(['alarm', 'i1', 'i2']);
    expect(q.next()?.text).toBe('alarm');
  });

  it('a line full of important notices sends the next important one to the tray', () => {
    const q = new ToastQueue();
    q.offer(n('now'));
    for (const t of ['x', 'y', 'z']) q.offer(n(t, 'important'));
    expect(q.offer(n('w', 'important'))).toBe('tray');
  });

  it('the same text again is merged with the one showing or waiting', () => {
    const q = new ToastQueue();
    q.offer(n('a'));
    q.offer(n('b'));
    expect(q.offer(n('a'))).toBe('merged');
    expect(q.offer(n('b'))).toBe('merged');
    expect(q.waiting).toHaveLength(1);
  });

  // Pulido: at 8x a game's progress notices used to queue up and show after the fact («Halfway there» while
  // production was already over). A newer notice about the same thing replaces the older one.
  it('a newer notice on the same topic replaces the one waiting', () => {
    const q = new ToastQueue();
    q.offer(n('news'));
    q.offer({ ...n('halfway'), topic: 'progress:p1' });
    q.offer({ ...n('almost'), topic: 'progress:p1' });
    expect(q.waiting.map((x) => x.text)).toEqual(['almost']);
  });

  it('a newer notice on the topic showing cuts it short and goes next', () => {
    const q = new ToastQueue();
    q.offer({ ...n('halfway'), topic: 'progress:p1' });
    q.offer(n('news'));
    expect(q.offer({ ...n('done'), topic: 'progress:p1' })).toBe('supersede');
    expect(q.next()?.text).toBe('done');
  });

  it('topics of different games do not replace each other', () => {
    const q = new ToastQueue();
    q.offer(n('now'));
    q.offer({ ...n('a half'), topic: 'progress:a' });
    q.offer({ ...n('b half'), topic: 'progress:b' });
    expect(q.waiting).toHaveLength(2);
  });
});

/** B1 (D-203): a notice stays as long as its text takes to read (it used to be 3.8 s for any text). */
import { readMs } from '../../src/ui/notifications';
describe('readMs', () => {
  it('gives a long notice more time than a short one, within limits', () => {
    const short = readMs('Guardado.');
    const long = readMs('Marta quiere hablar contigo sobre su sueldo: dice que en otros estudios le pagarían bastante más y que se lo está pensando en serio.');
    expect(short).toBeGreaterThanOrEqual(3500);
    expect(long).toBeGreaterThan(short + 3000);
    expect(readMs('palabra '.repeat(200))).toBe(12000);
  });
  it('is a little shorter when others are waiting, never under 3 s', () => {
    const t = 'Un aviso de longitud media con unas cuantas palabras dentro para leer.';
    expect(readMs(t, true)).toBeLessThan(readMs(t));
    expect(readMs('Hola', true)).toBeGreaterThanOrEqual(3000);
  });
});

/** B7 (D-210): the answer to a tap (a refusal) does not wait behind other notices — reproduced with an import refused on the title screen. */
describe('ToastQueue — the answer to a tap', () => {
  it('goes next at once, ahead of everything waiting, and the notice showing gives way', () => {
    const q = new ToastQueue();
    q.offer({ text: 'Alerta que espera un toque', level: 'important' });
    q.offer({ text: 'Otro importante', level: 'important' });
    expect(q.offer({ text: 'Ese archivo no es una partida', level: 'important' }, true)).toBe('supersede');
    expect(q.next()?.text).toBe('Ese archivo no es una partida');
    expect(q.waiting.map((x) => x.text)).toEqual(['Otro importante']);
  });
  it('without `now`, the same notice still waits its turn', () => {
    const q = new ToastQueue();
    q.offer({ text: 'A', level: 'important' });
    expect(q.offer({ text: 'B', level: 'important' })).toBe('queued');
  });
});
