import type { Proposal } from '../types';

// Invented content. No city, street, report or tree here is real.
// The species and what ails them are real: common lime suckers at the base, ash dieback,
// horse chestnut leaf miner browning leaves in late summer, birch polypore on dead birch.
const report = (date: string) => ({ report: 'Field report', date });

export const proposals: Proposal[] = [
  {
    id: '0412',
    place: 'Mill Lane 14',
    summary: 'The inspector names this lime as common lime, not small-leaved lime.',
    edits: [
      {
        field: 'species',
        from: 'Tilia cordata',
        to: 'Tilia × europaea',
        source: { ...report('3 November 2026'), quote: 'Two limes by the gate, both common lime, heavy suckers at the base.' },
        doubt: 'The register lists two limes at this address. I matched this one by its place in the row, not by a tag number.',
      },
    ],
  },
  {
    id: '0388',
    place: 'Canal Row 3',
    summary: 'Ash dieback has advanced and the inspector recommends felling.',
    edits: [
      {
        field: 'condition',
        from: 'fair',
        to: 'poor',
        source: { ...report('3 November 2026'), quote: 'Ash at number 3: crown dieback above half, lesions on the trunk.' },
      },
      {
        field: 'action',
        from: 'none',
        to: 'replace',
        source: { ...report('3 November 2026'), quote: 'Recommend felling before spring and replanting with another species.' },
      },
    ],
  },
  {
    id: '0127',
    place: 'School Yard',
    summary: 'The report describes brown leaves across the whole crown of the horse chestnut.',
    edits: [
      {
        field: 'condition',
        from: 'good',
        to: 'poor',
        source: { ...report('28 August 2026'), quote: 'Horse chestnut: leaves brown and curled across the whole crown.' },
        doubt: 'Brown leaves in late August are typical of leaf miner, which rarely harms the tree. The report does not say what caused them.',
      },
    ],
  },
  {
    id: '0551',
    place: 'Station Square 2',
    summary: 'A low branch hangs over the bus stop.',
    stale: 'A pruning order for this tree was logged by hand on 5 November, after the agent read the record.',
    edits: [
      {
        field: 'action',
        from: 'none',
        to: 'prune',
        source: { ...report('3 November 2026'), quote: 'Plane on the square: low branch over the bus stop, 2.1 m clearance.' },
      },
    ],
  },
  {
    id: '0230',
    place: 'Orchard Street 9',
    summary: 'The birch has not leafed since June and carries bracket fungus.',
    edits: [
      {
        field: 'condition',
        from: 'fair',
        to: 'dead',
        source: { ...report('3 November 2026'), quote: 'Birch at 9: no leaf since June, bark shedding, bracket fungus on the stem.' },
      },
      {
        field: 'action',
        from: 'none',
        to: 'replace',
        source: { ...report('3 November 2026'), quote: 'Remove and replant.' },
      },
    ],
  },
];
