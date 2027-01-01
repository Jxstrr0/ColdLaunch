// Who has the window while the clock is stopped. The menu only stops it. A replay (reel.js) brings its own time with it, and
// the camera (photo.js) can take over what you look at in either.
export const stage = {
  pace: 0, // how fast the held clock runs: 0 is stopped. The camera lets it run slowly
  reel: null, // a replay: { frame(seconds) gives back how long that was in its own time, at, flights, run, camera(seconds), light() }
  eye: null, // places the camera instead of whoever else would: fn(seconds)
  draw: null, // draws the picture again as it stands, for one of another size
};
