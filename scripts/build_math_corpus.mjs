import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { formulasCalc1 } from './data/formulas_calc_1.mjs';
import { formulasCalc2 } from './data/formulas_calc_2.mjs';
import { formulasLinear } from './data/formulas_linear.mjs';
import { formulasProb } from './data/formulas_prob.mjs';

import { methodsCalc } from './data/methods_calc.mjs';
import { methodsLinear } from './data/methods_linear.mjs';
import { methodsProb } from './data/methods_prob.mjs';
import { fadedCheckpoints } from './data/faded_checkpoints.mjs';

import { drillsCalc1 } from './data/drills_calc_1.mjs';
import { drillsCalc2 } from './data/drills_calc_2.mjs';
import { drillsLinear } from './data/drills_linear.mjs';
import { drillsProb } from './data/drills_prob.mjs';

import { pitfallsCalc } from './data/pitfalls_calc.mjs';
import { pitfallsLinear } from './data/pitfalls_linear.mjs';
import { pitfallsProb } from './data/pitfalls_prob.mjs';

import { szuRoadmap } from './data/szu_roadmap.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public/data');
fs.mkdirSync(outDir, { recursive: true });

const methodsWithFaded = [...methodsCalc, ...methodsLinear, ...methodsProb].map((m) =>
  fadedCheckpoints[m.id] ? { ...m, fadedCheckpoint: fadedCheckpoints[m.id] } : m
);

const bundles = {
  'formulas.json': [...formulasCalc1, ...formulasCalc2, ...formulasLinear, ...formulasProb],
  'methods.json': methodsWithFaded,
  'drills.json': [...drillsCalc1, ...drillsCalc2, ...drillsLinear, ...drillsProb],
  'pitfalls.json': [...pitfallsCalc, ...pitfallsLinear, ...pitfallsProb],
  'szu_roadmap.json': szuRoadmap,
};

for (const [filename, payload] of Object.entries(bundles)) {
  const fullPath = path.join(outDir, filename);
  const json = JSON.stringify(payload); // UTF-8 no BOM, minified
  fs.writeFileSync(fullPath, json, { encoding: 'utf8' });
  const bytes = Buffer.byteLength(json, 'utf8');
  const count = Array.isArray(payload) ? payload.length : `${payload.colleges.length} colleges / ${payload.scoreTiers.length} tiers / ${payload.phases.length} phases / ${payload.examTimePlan.length} sections`;
  console.log(`wrote ${filename.padEnd(18)} ${(bytes / 1024).toFixed(1).padStart(6)} KB  (${count})`);
}
