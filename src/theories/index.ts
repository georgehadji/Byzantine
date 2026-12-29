// The schools the engine can follow. To add one: write its file and list it here.
import type { Theory } from '../theory.ts';
import { committee } from './committee.ts';

export const THEORIES = { committee } satisfies Record<string, Theory>;
export type TheoryName = keyof typeof THEORIES;
