// =====================================================================
//  RALLY LEADER LIST  (edit this file by hand, then commit)
// =====================================================================
//  - updated:   date you last refreshed the numbers (YYYY-MM-DD)
//  - rotation:  bump this number by 1 after every bear hunt. The site
//               shifts the "open first" order so the same leaders don't
//               always get the first (fullest) rallies.
//  - leaders:   one entry per rally leader.
//      name          in-game name
//      power         total power in millions (e.g. 152.4)
//      lastDamage    leader's own rally damage in the last bear, in millions
//                    (from the battle report). Leave 0 if unknown.
//                    The list is sorted by this first, then by power,
//                    because power alone does not equal bear damage.
//      archerTier    highest archer tier, e.g. "T10", "T11 TG3"
//      leadHeroes    the three heroes they host with
//      trap          1 or 2 (which bear trap they lead on), or "both"
//      notes         anything else (time zone, availability, ...)
//
//  The names below are PLACEHOLDERS. Replace them with your leaders.
// =====================================================================

window.BEAR_DATA = {
  alliance: "HBK",
  kingdom: 2525,
  updated: "2026-11-29",
  rotation: 0,
  leaders: [
    { name: "Leader A", power: 180.0, lastDamage: 0, archerTier: "T10", leadHeroes: "Amadeus, Petra, Rosa", trap: 1, notes: "placeholder" },
    { name: "Leader B", power: 165.0, lastDamage: 0, archerTier: "T10", leadHeroes: "Amadeus, Petra, Rosa", trap: 1, notes: "placeholder" },
    { name: "Leader C", power: 150.0, lastDamage: 0, archerTier: "T9",  leadHeroes: "Zoe, Petra, Rosa",     trap: 1, notes: "placeholder" },
    { name: "Leader D", power: 140.0, lastDamage: 0, archerTier: "T9",  leadHeroes: "Zoe, Petra, Rosa",     trap: 2, notes: "placeholder" },
    { name: "Leader E", power: 130.0, lastDamage: 0, archerTier: "T9",  leadHeroes: "Zoe, Jabel, Quinn",    trap: 2, notes: "placeholder" },
    { name: "Leader F", power: 120.0, lastDamage: 0, archerTier: "T8",  leadHeroes: "Howard, Jabel, Quinn", trap: 2, notes: "placeholder" }
  ]
};
