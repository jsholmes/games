// Where the first Candy Cast fish live in the real world: the lake and river ones,
// and the ones that swim between rivers and the sea.
// in: kinds of water. where: parts of the world (the codes are in places.js), also places
// where people brought the fish long ago. t: coldest and warmest water it likes, in Celsius.

const home = (waters, where, min, max) => ({ in: waters.split(' '), where: where.split(' '), t: [min, max] });

export const HOMES_FRESH = {
  // ---------- lakes and ponds ----------
  guppy: home('river lake', 'samerica camerica islands sasia easia africa australia', 18, 32),
  perch: home('lake river', 'namerica nwamerica', 2, 27),
  bluegill: home('lake river', 'namerica nwamerica camerica easia africa islands', 11, 32),
  pumpkinseed: home('lake river', 'namerica nwamerica europe', 8, 29),
  crappie: home('lake river', 'namerica nwamerica camerica', 8, 30),
  catfish: home('lake river', 'namerica nwamerica camerica europe easia islands', 10, 32),
  smallmouth: home('lake river', 'namerica nwamerica easia africa islands', 8, 28),
  walleye: home('lake river', 'namerica nwamerica', 2, 24),
  carp: home('lake river', 'europe nasia easia sasia namerica nwamerica camerica samerica africa australia nzealand islands', 6, 31),
  gar: home('lake river', 'namerica', 10, 32),
  bowfin: home('lake river', 'namerica', 10, 31),
  koi: home('lake river', 'easia sasia nzealand australia islands', 6, 30),
  bass: home('lake river', 'namerica nwamerica camerica samerica europe easia africa islands', 10, 32),
  pike: home('lake river', 'europe nasia namerica nwamerica africa islands', 1, 24),
  muskie: home('lake river', 'namerica', 5, 26),
  // ---------- cool rivers ----------
  trout: home('river lake', 'nwamerica namerica camerica samerica europe nasia easia sasia africa australia nzealand islands', 3, 20),
  brook: home('river lake', 'namerica nwamerica europe easia sasia samerica africa australia nzealand islands', 2, 18),
  whitefish: home('river lake', 'nwamerica', 2, 17),
  brown: home('river lake shore', 'europe nasia easia sasia namerica nwamerica samerica africa australia nzealand islands neatl', 3, 20),
  cutthroat: home('river lake', 'nwamerica', 3, 18),
  grayling: home('river lake', 'nwamerica nasia', 1, 16),
  coho: home('river lake shore open', 'nwamerica namerica samerica nasia easia nepac nwpac', 4, 17),
  sockeye: home('river lake open', 'nwamerica nasia easia nzealand nepac nwpac', 3, 16),
  chinook: home('river lake shore open', 'nwamerica namerica samerica nzealand australia nasia nepac nwpac', 4, 18),
  sturgeon: home('river', 'nwamerica', 6, 20),
  // ---------- jungle rivers ----------
  discus: home('river lake', 'samerica', 24, 32),
  piranha: home('river lake', 'samerica', 20, 31),
  oscar: home('river lake', 'samerica namerica islands australia sasia', 21, 32),
  arowana: home('river lake', 'samerica', 22, 31),
  peacock: home('lake river', 'samerica namerica camerica sasia islands', 22, 32),
  pacu: home('river lake', 'samerica sasia', 21, 32),
  motoro: home('river lake', 'samerica', 21, 31),
  payara: home('river', 'samerica', 22, 30),
  dorado: home('river', 'samerica', 15, 29),
  elecel: home('river lake', 'samerica', 22, 31),
  redtail: home('river', 'samerica', 21, 31),
  arapaima: home('river lake', 'samerica', 23, 32),
  // ---------- fish that swim between the sea and the rivers ----------
  smelt: home('lake river shore', 'namerica nwatl arctic', 0, 14),
  char: home('lake river shore', 'nwamerica namerica europe nasia arctic nwatl neatl', 0, 14),
  salmon: home('river lake shore', 'namerica europe samerica nzealand australia islands nwatl neatl', 3, 18),
  mullet: home('river shore flats', 'namerica nwamerica camerica samerica africa australia nzealand islands sasia easia europe carib nwatl swatl tepac sepac nepac med eatl safrica indian wpac nwpac cpac aus', 14, 32),
  snook: home('river shore flats', 'camerica namerica samerica islands carib swatl', 20, 32),
  tarpon: home('river shore flats', 'camerica namerica samerica islands carib swatl eatl', 22, 32),
};
