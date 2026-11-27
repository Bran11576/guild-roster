export type RaidRole = "Tank" | "Healer" | "Melee DPS" | "Ranged DPS";

export interface SpecInfo {
  name: string;
  role: RaidRole;
}

export interface ClassInfo {
  name: string;
  color: string;
  specs: SpecInfo[];
}

export const WOW_CLASSES: ClassInfo[] = [
  {
    name: "Death Knight",
    color: "#C41E3A",
    specs: [
      { name: "Blood", role: "Tank" },
      { name: "Frost", role: "Melee DPS" },
      { name: "Unholy", role: "Melee DPS" },
    ],
  },
  {
    name: "Demon Hunter",
    color: "#A330C9",
    specs: [
      { name: "Havoc", role: "Melee DPS" },
      { name: "Vengeance", role: "Tank" },
      { name: "Devourer", role: "Ranged DPS" },
    ],
  },
  {
    name: "Druid",
    color: "#FF7C0A",
    specs: [
      { name: "Balance", role: "Ranged DPS" },
      { name: "Feral", role: "Melee DPS" },
      { name: "Guardian", role: "Tank" },
      { name: "Restoration", role: "Healer" },
    ],
  },
  {
    name: "Evoker",
    color: "#33937F",
    specs: [
      { name: "Devastation", role: "Ranged DPS" },
      { name: "Preservation", role: "Healer" },
      { name: "Augmentation", role: "Ranged DPS" },
    ],
  },
  {
    name: "Hunter",
    color: "#AAD372",
    specs: [
      { name: "Beast Mastery", role: "Ranged DPS" },
      { name: "Marksmanship", role: "Ranged DPS" },
      { name: "Survival", role: "Melee DPS" },
    ],
  },
  {
    name: "Mage",
    color: "#3FC7EB",
    specs: [
      { name: "Arcane", role: "Ranged DPS" },
      { name: "Fire", role: "Ranged DPS" },
      { name: "Frost", role: "Ranged DPS" },
    ],
  },
  {
    name: "Monk",
    color: "#00FF98",
    specs: [
      { name: "Brewmaster", role: "Tank" },
      { name: "Mistweaver", role: "Healer" },
      { name: "Windwalker", role: "Melee DPS" },
    ],
  },
  {
    name: "Paladin",
    color: "#F48CBA",
    specs: [
      { name: "Holy", role: "Healer" },
      { name: "Protection", role: "Tank" },
      { name: "Retribution", role: "Melee DPS" },
    ],
  },
  {
    name: "Priest",
    color: "#FFFFFF",
    specs: [
      { name: "Discipline", role: "Healer" },
      { name: "Holy", role: "Healer" },
      { name: "Shadow", role: "Ranged DPS" },
    ],
  },
  {
    name: "Rogue",
    color: "#FFF468",
    specs: [
      { name: "Assassination", role: "Melee DPS" },
      { name: "Outlaw", role: "Melee DPS" },
      { name: "Subtlety", role: "Melee DPS" },
    ],
  },
  {
    name: "Shaman",
    color: "#0070DD",
    specs: [
      { name: "Elemental", role: "Ranged DPS" },
      { name: "Enhancement", role: "Melee DPS" },
      { name: "Restoration", role: "Healer" },
    ],
  },
  {
    name: "Warlock",
    color: "#8788EE",
    specs: [
      { name: "Affliction", role: "Ranged DPS" },
      { name: "Demonology", role: "Ranged DPS" },
      { name: "Destruction", role: "Ranged DPS" },
    ],
  },
  {
    name: "Warrior",
    color: "#C69B6D",
    specs: [
      { name: "Arms", role: "Melee DPS" },
      { name: "Fury", role: "Melee DPS" },
      { name: "Protection", role: "Tank" },
    ],
  },
];

export const DAYS_OF_WEEK = [
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
  "Monday",
];

export const DIFFICULTY_GOALS = [
  "Heroic (AOTC)",
  "Mythic Progression",
  "Both (Heroic -> Mythic)",
];

export function getClassColor(className: string): string {
  return WOW_CLASSES.find((c) => c.name === className)?.color ?? "#CBD5E1";
}