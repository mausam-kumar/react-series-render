/** Every V02 scene component, by script id. */
import type React from 'react';
import {SCENES_1} from './scenes_1';
import {SCENES_2} from './scenes_2';
import {SCENES_3} from './scenes_3';

export const ALL: Record<string, React.FC> = {...SCENES_1, ...SCENES_2, ...SCENES_3};
