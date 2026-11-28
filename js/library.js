/* InviteX sample library: ready background music and moving background videos any host can use.
 * The files live in media/library/ and are made by tools/make-sample-library.py. They are InviteX's
 * own work (no outside recordings or footage), released under CC0: see media/library/LICENCE.md.
 * A picked item is stored on the invitation like an upload, as its path, e.g. inv.media.music =
 * 'media/library/music/shehnai-welcome.mp3', so the guest page plays it with no extra code. */
(function () {
  'use strict';
  const BASE = 'media/library/';
  // occasions: category ids from IXT.CATEGORIES this suits best (shown first for those).
  const MUSIC = [
    { id: 'shehnai-welcome', title: 'Shehnai welcome', mood: 'Shehnai and tanpura with a soft dholak. Traditional and auspicious.', secs: 54, occasions: ['wedding', 'engagement', 'religious', 'housewarming'] },
    { id: 'dhol-celebration', title: 'Dhol celebration', mood: 'Lively dhol beat and a bright string riff. For sangeet, mehendi and festivals.', secs: 55, occasions: ['wedding', 'engagement', 'festival', 'community'] },
    { id: 'sitar-evening', title: 'Sitar evening', mood: 'Calm sitar over a tanpura drone. Graceful and unhurried.', secs: 60, occasions: ['anniversary', 'engagement', 'religious', 'farewell'] },
    { id: 'temple-bells-flute', title: 'Temple bells & flute', mood: 'Bansuri flute with temple bells. Peaceful and devotional.', secs: 60, occasions: ['religious', 'housewarming', 'festival'] },
    { id: 'birthday-party', title: 'Birthday party', mood: 'Bouncy, cheerful tune with claps and chimes. An original melody.', secs: 49, occasions: ['birthday', 'school'] },
    { id: 'soft-piano', title: 'Soft piano', mood: 'Gentle piano and strings. Elegant for any event, including work events.', secs: 60, occasions: ['anniversary', 'corporate', 'conference', 'launch', 'farewell', 'custom', 'school'] },
  ].map((x) => ({ ...x, kind: 'audio', ref: BASE + 'music/' + x.id + '.mp3' }));
  const VIDEO = [
    { id: 'golden-sparkles', title: 'Golden sparkles', mood: 'Gold sparkles rising on deep maroon.', occasions: ['wedding', 'engagement', 'anniversary', 'festival'] },
    { id: 'marigold-petals', title: 'Marigold petals', mood: 'Marigold and rose petals falling on cream.', occasions: ['wedding', 'religious', 'housewarming', 'festival', 'community'] },
    { id: 'diya-lights', title: 'Diya lights', mood: 'A row of flickering diyas under a night sky.', occasions: ['religious', 'housewarming', 'festival', 'farewell'] },
    { id: 'balloons-confetti', title: 'Balloons & confetti', mood: 'Colourful balloons floating up with confetti.', occasions: ['birthday', 'school', 'launch'] },
    { id: 'navy-gold-bokeh', title: 'Navy & gold lights', mood: 'Soft gold lights drifting on navy blue. Elegant and calm.', occasions: ['corporate', 'conference', 'launch', 'anniversary', 'custom', 'farewell'] },
  ].map((x) => ({ ...x, kind: 'video', secs: 10, ref: BASE + 'video/' + x.id + '.mp4', poster: BASE + 'video/' + x.id + '.jpg' }));
  const ALL = [...MUSIC, ...VIDEO];
  const find = (ref) => ALL.find((x) => x.ref === ref) || null;
  // Items that suit this occasion first, keeping the catalogue order otherwise.
  const forOccasion = (list, category) => [...list].sort((a, b) => (b.occasions.includes(category) - a.occasions.includes(category)));
  // The track a new invitation starts with: the first one listed for its occasion.
  const defaultMusic = (category) => (MUSIC.find((x) => x.occasions.includes(category)) || MUSIC.find((x) => x.id === 'soft-piano')).ref;
  window.IXLibrary = { MUSIC, VIDEO, find, isLibrary: (ref) => !!find(ref), forOccasion, defaultMusic };
})();
