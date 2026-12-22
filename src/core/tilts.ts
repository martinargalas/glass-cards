import { tr } from "../i18n";

/** The quick tilts a blind has when none are set: shut, half, open. */
export const defaultTilts = () => [
  { name: tr("Close"), value: 0 },
  { name: tr("Half"), value: 50 },
  { name: tr("Open"), value: 100 },
];
