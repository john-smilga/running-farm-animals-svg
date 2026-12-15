# Running Farm Animals SVG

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

## Run it

```bash
npm install
npm run dev
```

## Built with

React, TypeScript, Tailwind CSS and Vite.

## Credits

The silhouettes are based on public-domain drawings from Wikimedia Commons: `US_Beef_cuts.svg` and `American_Pork_Cuts.svg`.
