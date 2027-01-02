// What the files in play/ share and change. M: values (which file sets it first). hub: functions of files that are loaded later; a file further up calls hub.name().
export const M = {
  S: undefined, // week
  had: undefined, // week
  feat: undefined, // week
  track: undefined, // week
  hands: undefined, // stage
  next: undefined, // stage
  built: undefined, // loading
  held: undefined, // loading
  upTo: undefined, // start: while a room is being built, only so many of ctx.updates run
  inFrame: undefined, // loading
  loading: undefined, // loading
  envAt: undefined, // light
  leme: undefined, // leme
  ac: undefined, // sound
  out: undefined, // sound
  yaw: undefined, // input
  pitch: undefined, // input
  dragT: undefined, // input
  mode: undefined, // input
  stage: undefined, // input
  act: undefined, // input
  pin: undefined, // hud
  busy: undefined, // falls
  talker: undefined, // falls
  keep: undefined, // menu
  emote: undefined, // walk
  emoteT: undefined, // walk
  dist: undefined, // walk
  vy: undefined, // walk
  at: undefined, // walk
  chatT: undefined, // walk
  saidT: undefined, // walk
  sayer: undefined, // walk
  mapT: undefined, // walk
  dirty: undefined, // frame
  titleOn: undefined, // frame
  lightT: undefined, // frame
  lampT: undefined, // frame
  folkT: undefined, // frame
};
export const hub = {};
