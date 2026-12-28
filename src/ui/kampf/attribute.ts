// Attribute auf der Bühne: das Schild mit den Wörtern, ihr Zeichen und die Grundform.
import { attribut } from '../../daten/index.ts'
import type { AttributDef } from '../../sim/typen.ts'
import { el } from '../dom.ts'

/** ▼ schwächt, ▲ stärkt, zwei verbundene Punkte helfen den anderen: ohne Farbe zu unterscheiden. Aussehen in kampf.css */
export const attributzeichen = (art: AttributDef['art']): HTMLElement =>
  el('i', { klasse: `attributzeichen ${art}`, attr: { 'aria-hidden': true } })

/** Das Wort, wenn der Name der Maschine nicht dabeisteht: «träge» */
export const grundform = (id: string): string => attribut(id).grundform ?? attribut(id).stamm

/** Ein Schild je Attribut. */
export const attributschilder = (ids: readonly string[]): HTMLElement[] =>
  ids.map((id) => {
    const { art } = attribut(id)
    return el(
      'span',
      { klasse: `attribut ${art}`, attr: { 'data-attribut': id } },
      attributzeichen(art),
      el('b', '', grundform(id)),
    )
  })
