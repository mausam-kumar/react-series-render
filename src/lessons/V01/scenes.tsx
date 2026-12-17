/** Every V01 scene component, by script id. */
import type React from 'react';
import {SCENES_A} from './scenes_a';
import {SCENES_B} from './scenes_b';
import {SCENES_C} from './scenes_c';
import {SCENES_R9} from './scenes_r9';

export const ALL: Record<string, React.FC> = {...SCENES_A, ...SCENES_B, ...SCENES_C, ...SCENES_R9};
