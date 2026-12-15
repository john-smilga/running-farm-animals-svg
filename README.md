# Running Farm Animals SVG

**[Live demo](https://running-farm-animals.netlify.app/)**

![A cow runs in, brakes and backs into place, then swaps with a pig](./preview.gif)

A cow and a pig that run onto the screen, brake, back up into place and stand there breathing. Switch between them and one runs out as the other runs in.

There is no video, GIF, sprite sheet or animation library. Each animal is a single flat SVG outline, moved with code.

## How it works

1. **Cut the outline into pieces.** The silhouette is split into body, head, ear, tail and legs. The pieces overlap, so no gaps show when they move.
2. **Plan the footsteps first.** Where and when every foot lands is worked out before the animal moves. Planted feet stay put and the body passes over them.
3. **Bend the legs to reach.** Each leg is angled so its foot meets the planned spot (inverse kinematics).
4. **Make everything a function of time.** The pose at any millisecond is always the same, so a dropped frame changes nothing.
5. **Skip React while moving.** React draws the SVG once. After that, `requestAnimationFrame` updates it directly.
6. **Add the small things.** Dust, breath, a tail swish, a stomp, and a head that follows the mouse.

The strides were modeled on Eadweard Muybridge's 1880s photographs of a running ox and sow.

Click the card or press Escape to skip the run. If your system asks for reduced motion, the animals simply stand still.

## Why I built it this way

I needed something similar for a project at work, so I built it with the tools I already use: React, TypeScript and plain SVG.

- **Code instead of a video or GIF.** The animals stay sharp at any size, take their colors from CSS, and adjust the run to the width of the card.
- **Planned footsteps instead of a looping run.** It takes more code, but the feet don't slip while it runs, and the animal always stops in the right place.
- **Direct SVG updates instead of React state.** The page doesn't re-render on every frame.

The trade-off is that the rig is made by hand for each outline, so a new animal means marking its joints again.

## Tests

The motion is plain math, so it is tested without a browser: planted feet stay put, nothing jerks, and the run ends exactly in the standing pose.

```bash
npm test
```

## Run it

```bash
npm install
npm run dev
```

## Built with

React, TypeScript, Tailwind CSS, Vite and Vitest.

## Credits

The silhouettes are based on public-domain drawings from Wikimedia Commons: `US_Beef_cuts.svg` and `American_Pork_Cuts.svg`.
