/**
 * 0.45.0 (E2): the Pets menu, moved out of gameUI.ts unchanged (D-153, D-155). It reads the state and
 * sends commands through the host (the game UI); it keeps nothing of its own.
 */
import { h } from '../dom';
import { fmtMoney, t } from '../../i18n/i18n';
import { iconUrl, type IconName } from '../../render/icons';
import { petDef, PETS } from '../../content/pets';
import { favoritePerson, favoriteThing, PET_HAPPY, petThings, TREAT_PRICE, treatWait } from '../../sim/systems/pets';
import type { PanelHost } from './host';

const icon = (name: IconName, size = 22) => h('img.px', { src: iconUrl(name, 32), width: size, height: size, alt: '', dataset: { icon: name } });

/**
 * 0.43.0 (D-153): the Pets menu. One card per pet: who it lives here — breed, temperament,
 * what it likes, mood, energy, what it is doing now, since when and how often it was petted —
 * with its actions (pet it, call it, see it, follow it with the camera, take it home); and
 * the ones not living here yet, to adopt. At the top, what they bring to the studio
 * (atmosphere while happy) and what they cost (food per day), and how they get along.
 */
export function showPetsPanel(host: PanelHost, focus?: string, confirmHome?: string, watch = false): void {
  const s = host.state;
  const pets = s.office.pets ?? [];
  const happy = pets.filter((p) => p.joy >= PET_HAPPY).length;
  const food = pets.reduce((a, p) => a + (petDef(p.id)?.upkeep ?? 0), 0);
  const followed = host.scene.followId?.startsWith('pet:') ? host.scene.followId.slice(4) : null;
  const act = (id: string, kind: 'pet_pet' | 'call_pet' | 'treat_pet' | 'play_pet') => {
    const def = petDef(id)!;
    const res = host.game.dispatch({ type: kind, pet: id });
    if (!res.ok) { host.toast(t(`error.${res.error}`), 'alert'); return; }
    host.sfx('coin');
    const key = kind === 'pet_pet' ? 'petted' : kind === 'call_pet' ? 'called' : kind === 'treat_pet' ? 'treat' : 'play';
    host.toast(t(`pet.toast.${key}${def.shy ? '_shy' : ''}`, { name: def.name }), kind === 'treat_pet' ? 'bone' : kind === 'play_pet' ? 'ball' : def.shy ? 'storm' : 'heart', { go: 'pets', level: 'secondary' });
    // 0.44.0: a treat or a game is worth watching: the view goes to it (the menu stays open beside it).
    if (kind === 'treat_pet' || kind === 'play_pet') host.scene.lookAtPet(id);
    host.renderHud(true);
    // B1 (D-204): the card stops time, but what you just did is worth watching: time runs while it plays out.
    host.showPets(id, undefined, kind !== 'pet_pet');
  };
  const thing = (defId: string | null) => (defId ? t(`item.${defId}.name`) : null);
  const bar = (v: number, cls: string) => h(`div.bar.${cls}`, null, h('i', { style: { width: `${Math.round(v)}%` } }));
  const cardOf = (def: (typeof PETS)[number]) => {
    const id = def.id;
    const p = pets.find((x) => x.id === id);
    const head = h('div.row.between', null,
      h('h3', null, icon(def.kind === 'dog' ? 'heart' : 'star', 18), ' ', def.name),
      h('div.row', null, h('span.chip', null, t(`pet.${id}.breed`)), h('span.chip.trait', { title: t('pet.card.temper') }, t(`pet.${id}.temper`))));
    if (!p) {
      return h('article.pet-card.away', { dataset: { pet: id } }, head,
        h('p.hint', null, t(`pet.${id}.desc`)),
        h('p.hint', null, h('b', null, `${t('pet.card.likes')}: `), t(`pet.${id}.likes`)),
        h('div.row.between', null,
          h('span.price', null, fmtMoney(def.price), h('span.upkeep', null, ` ${t('pet.shop.upkeep', { money: def.upkeep })}`)),
          h('button.big-btn.mint.small', { dataset: { act: 'adopt' }, disabled: s.company.money < def.price, onclick: () => {
            const res = host.game.dispatch({ type: 'adopt_pet', pet: id });
            if (!res.ok) { host.toast(t(`error.${res.error}`), 'alert'); return; }
            host.sfx('coin');
            host.toast(t('pet.toast.adopted', { name: def.name }), 'heart', { go: 'pets' });
            host.renderHud(true);
            host.showPets(id);
          } }, t('pet.shop.adopt', { money: def.price }))));
    }
    const mood = p.joy >= 70 ? 'happy' : p.joy >= PET_HAPPY ? 'ok' : 'low';
    const energy = p.energy >= 60 ? 'high' : p.energy >= 30 ? 'mid' : 'low';
    const pettedToday = p.lastPetDay === s.day;
    // 0.44.0 (D-155): its favourite toy and bed (from use), and its person (from time spent together).
    const favToy = thing(favoriteThing(p, 'toy')), favBed = thing(favoriteThing(p, 'bed'));
    const fav = favoritePerson(p);
    const favName = fav ? s.empirians.find((e) => e.id === fav.id)?.name : undefined;
    const wait = treatWait(s, p), treated = wait > 0;
    const hasToy = petThings(s.office, id, 'toy').length > 0;
    // UX (D-173): how it is and what you can do with it; who it is, its habits and the rest, folded.
    return h(`article.pet-card${id === focus ? '.focus' : ''}`, { dataset: { pet: id } }, head,
      h('div.pet-stats', null,
        h('div.row.between', null, h('span', null, t('pet.card.mood')), h(`b.${mood === 'low' ? 'bad' : 'good'}`, { dataset: { mood } }, t(`pet.mood.${mood}`))), bar(p.joy, 'good'),
        h('div.row.between', null, h('span', null, t('pet.card.energy')), h('b', null, t(`pet.energy.${energy}`))), bar(p.energy, 'energy')),
      h('p.hint.task', { dataset: { doing: p.act } }, h('b', null, `${t('pet.card.doing')}: `), t(`pet.act.${p.act}`)),
      h('div.row.pet-actions', null,
        h('button.big-btn.mint.small', { dataset: { act: 'pet' }, onclick: () => act(id, 'pet_pet') }, icon('heart', 16), ` ${t('pet.card.pet')}`),
        h('button.big-btn.ghost.small', { dataset: { act: 'call' }, onclick: () => act(id, 'call_pet') }, icon('chat', 16), ` ${t('pet.card.call')}`),
        h('button.big-btn.ghost.small', { dataset: { act: 'treat' }, disabled: treated || s.company.money < TREAT_PRICE, title: treated ? t('pet.card.treat_done', { days: wait }) : t('pet.card.treat_hint'), onclick: () => act(id, 'treat_pet') }, icon('bone', 16), ` ${treated ? t('pet.card.treat_done', { days: wait }) : t('pet.card.treat', { money: TREAT_PRICE })}`),
        h('button.big-btn.ghost.small', { dataset: { act: 'play' }, disabled: !hasToy, title: t(hasToy ? 'pet.card.play_hint' : 'pet.card.play_none', { name: def.name }), onclick: () => act(id, 'play_pet') }, icon('ball', 16), ` ${t('pet.card.play')}`)),
      host.more(`pet-more-${id}`, t('pet.card.more', { name: def.name }),
      h('p.hint', null, t(`pet.${id}.desc`)),
      h('p.hint', { dataset: { bond: fav && favName ? fav.level : 'none' } }, h('b', null, `${t('pet.card.bond')}: `),
        fav && favName ? t(`pet.bond.${def.shy ? 'trust' : fav.level}`, { name: favName }) : t(def.shy ? 'pet.bond.none_shy' : 'pet.bond.none')),
      favToy || favBed
        ? h('p.hint', { dataset: { favs: [favoriteThing(p, 'toy'), favoriteThing(p, 'bed')].filter(Boolean).join(',') } }, h('b', null, `${t('pet.card.favorites')}: `), [favToy, favBed].filter(Boolean).join(' · '))
        : h('p.hint', null, h('b', null, `${t('pet.card.likes')}: `), t(`pet.${id}.likes`)),
      h('p.hint.small', null, t('pet.card.since', { day: p.adoptedDay }), ' · ', t('pet.card.petted', { n: p.petted ?? 0 }), ' · ', t('pet.card.upkeep', { money: def.upkeep }),
        pettedToday ? h('span.chip.small.good', null, ` ${t('pet.card.petted_today')}`) : null),
      h('div.row.pet-actions', null,
        h('button.big-btn.ghost.small', { dataset: { act: 'see' }, onclick: () => { host.scene.lookAtPet(id); host.closeModal(true); } }, icon('home', 16), ` ${t('pet.card.see')}`),
        h(`button.big-btn.ghost.small${followed === id ? '.on' : ''}`, { dataset: { act: 'follow' }, onclick: () => { host.scene.lookAtPet(id, followed !== id); host.closeModal(true); } }, icon('move', 16), ` ${t(followed === id ? 'pet.card.unfollow' : 'pet.card.follow')}`)),
      confirmHome === id
        ? h('div.row', null, h('p.hint.warn', null, t('pet.card.home_confirm', { name: def.name })),
          h('button.big-btn.coral.small', { dataset: { act: 'home-yes' }, onclick: () => {
            const res = host.game.dispatch({ type: 'pet_home', pet: id });
            if (!res.ok) { host.toast(t(`error.${res.error}`), 'alert'); return; }
            host.toast(t('pet.toast.home', { name: def.name }), 'home');
            host.renderHud(true);
            host.showPets();
          } }, t('pet.card.home')),
          h('button.big-btn.small', { dataset: { act: 'home-no' }, onclick: () => host.showPets(id) }, t('decor.cancel')))
        : h('button.big-btn.ghost.small.pet-home', { dataset: { act: 'home' }, onclick: () => host.showPets(id, id) }, t('pet.card.home'))));
  };
  const here = PETS.filter((d) => pets.some((p) => p.id === d.id));
  const away = PETS.filter((d) => !pets.some((p) => p.id === d.id));
  const card = h('div.card.pets-menu', null, host.closeBtn(), host.hubHead('studio', 'pets'),
    h('h2', null, icon('heart', 22), ' ', t('pet.menu.title')),
    h('p.sub', null, pets.length ? t('pet.menu.summary', { n: pets.length, happy, food }) : t('pet.menu.empty')),
    here.length ? h('div.pets-list', { id: 'pets-here' }, ...here.map(cardOf)) : null,
    // With pets at home, the ones to adopt wait folded; with none, they are the window.
    away.length ? (here.length
      ? host.more('pets-adopt', t('pet.menu.adopt_n', { n: away.length }), h('div.pets-list', { id: 'pets-away' }, ...away.map(cardOf)))
      : h('div', null, h('div.label', null, t('pet.menu.adopt')), h('div.pets-list', { id: 'pets-away' }, ...away.map(cardOf)))) : null,
    host.more('pets-tips', t('pet.menu.tips'),
      pets.length >= 2 ? h('p.hint', null, t('pet.menu.together')) : null,
      h('p.hint.small', null, t('pet.menu.tip'))),
  );
  host.openModal('pets', card, { cls: 'desk-side', pause: !watch }); // B1 (D-203): time stops here too (not to watch a treat or a game)
  if (watch) host.watchTime();
  if (focus) requestAnimationFrame(() => (card.querySelector(`[data-pet="${focus}"]`) as HTMLElement | null)?.scrollIntoView({ block: 'nearest' }));
}
