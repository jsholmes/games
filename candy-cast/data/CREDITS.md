# Where the map comes from

These files let you type nearly any place on Earth and fish there. `tools/build-places.py` makes them.
They only hold small facts (names, where things are, how high and how hilly), packed very small.

- **Towns** (`places-towns.json`): from [GeoNames](https://www.geonames.org/), shared under
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), by way of the npm package
  [all-the-cities](https://github.com/zeke/all-the-cities) (MIT). We picked towns, shortened the facts and added some of our own.
- **Lakes, rivers, seas, islands, mountains, parks, states and countries** (`places-waters.json`, `places-world.json`,
  and the state, river and lake names in `places-towns.json`): from [Natural Earth](https://www.naturalearthdata.com/), public domain.
- **How high and how hilly**: from the [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) on AWS, gathered by Mapzen.
  Their data comes from many places, among them SRTM and 3DEP (courtesy of the U.S. Geological Survey), GMTED2010, ETOPO1 (NOAA),
  ArcticDEM, Geoscience Australia, LINZ (New Zealand), data.gov.uk, Kartverket (Norway), data.gv.at (Austria), INEGI (Mexico)
  and Natural Resources Canada.
- **Climates**: the Köppen-Geiger world map, by way of the Python package [kgcpy](https://pypi.org/project/kgcpy/)
  (BSD 3-Clause, Copyright 2022, CWRU SDLE LAB).
  See Rubel, Brugger, Haslinger and Auer, 2017,
  *The climate of the European Alps: Shift of very high resolution Köppen-Geiger climate zones 1800-2100*, doi 10.1127/metz/2016/0816.
- **Famous fishing places and nicknames**: our own list, in `tools/extra-places.txt`.
