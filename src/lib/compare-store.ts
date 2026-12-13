import { useSyncExternalStore } from "react";
import type { Player } from "./fc-types";

const KEY = "compare-players";
let state: Player[] = [];
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { state = JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { state = []; }
}
function set(next: Player[]) {
  state = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  subs.forEach((f) => f());
}
const EMPTY: Player[] = [];

export const compareStore = {
  toggle(p: Player) {
    load();
    if (state.some((x) => x.id === p.id)) set(state.filter((x) => x.id !== p.id));
    else set([...state, p].slice(-3));
  },
  add(p: Player) {
    load();
    const existing = state.findIndex((x) => x.id === p.id);
    set(existing >= 0 ? state.map((x) => x.id === p.id ? p : x) : [...state, p].slice(-3));
  },
  remove(id: number) { load(); set(state.filter((x) => x.id !== id)); },
  clear() { set([]); },
};

export function useCompare() {
  return useSyncExternalStore(
    (f) => { load(); subs.add(f); f(); return () => subs.delete(f); },
    () => { load(); return state; },
    () => EMPTY,
  );
}
