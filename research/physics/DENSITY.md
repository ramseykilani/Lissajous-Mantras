# Does the agreement survive a change in how we count frequency?

## Plan

Five whole-percent ranges survived the first [MRI and articulation comparison](MOUTH.md) with Studio's lower conditions, equal thirds and a shared upward Om reaching all seven positions. That finding is known before this analysis. The positions 5% and 95% have **no privileged status**. Test what fraction of the *continuous* endpoint plane works, including points between whole percents. Compare the full span separately. Change one common scale for all sounds, without moving the plotted shape or stretching time. Consider the ordinary Local rule with original and zero margins, the supplied drawing along its arc and horizontal axis, the measured lip distance with equal posterior spacing, and the measured five-place interpretation of the drawing. Use the two [seated guides](BODY.md) as challenges. Endpoint area is a geometric measure of sensitivity. A uniform prior on the actual Om endpoints would need a separate argument.

For each sound use **the same** [motion rule](../paths.ts) with the measured site or comparison spacing. Sweep between opposite interval edges `l,u` at `z(t)=l+(u−l)(1−cos πt)/2`. Radius is `sin πt`. Visible area `A(t)=2 sin²(πt)√[z(1−z)]` supplies carrier power. Let `h(t)=a+(b−a)z(t)`. The physically interesting part of this check is whether the actual movement passes through a proposed region with substantial weight even if we stop sampling the carrier at integer frequencies.

### A continuous prediction

Push the area measure forward through height. On the unscaled axis its density is

`ρ(z) ∝ √[(z−l)(u−z) z(1−z)]` on `[l,u]`.

This follows because `|dz/dt|=(u−l)π sin(πt)/2` and `sin(πt)=2√[(z−l)(u−z)]/(u−l)`. Under the common scale, divide density by `b−a` at `(h−a)/(b−a)`. The shape across position is independent of the calibration. It is the exact prediction for the amount of area passing through each location. It also gives the leading **interior** spectral density at high carrier resolution. In the phase `2πB(∫h−ft)` the stationary point solves `h(t)=f` in normalized units. Its curvature is proportional to `h′(t)`. Squaring the leading term in the [stationary-phase approximation](https://math.mit.edu/~dyatlov/semisnap/Lecture2.pdf#page=3) gives `A(t)/(B|h′(t)|)`. Edges and finite Fourier lobes require separate treatment. This is not an assertion about the sensation, a sound in Hz, or uniform accuracy up to a turning point.

Measure more than half the area in each of the five target regions. Also require every point attaining at least 99% of the largest **density** in the corresponding region. Do not require an artificial peak within Om’s uniform final area. Require crossing into all seven regions and both majority area and area center at Brow in the last third. Check the two estimated spoken durations independently. Report endpoint area bounds using monotone brackets and verify the discrete 63 cases using time-domain integration. Inspect changes toward high carrier resolution on full travel and 5–95%, including exact continuous band integration for the sampled signal. The two sibilant alternatives still share an identical curve with one of the first five. They cannot have distinct majority locations on this model.

### Bound every endpoint pair

In a fixed guide start with `0 ≤ a < first boundary` and `last boundary < b ≤ 1`. Every height increases with a and b. For any fixed threshold the total power below it therefore decreases with both coordinates, so a rectangle’s lower left and upper right give valid extremes. Bound a region’s share using the difference of these cumulative ranges. Bound peak containment by testing the lower and upper ends of its high-density interval at those same corners. For Om let `x=(1−cos πd)/2` for final duration d. Its last interval is `[b−x(b−a),b]`. With Brow bounds L and R, majority area and center there are equivalent to `2(b−R)<x(b−a)<2(R−L)` when `b>R`. These are linear conditions on the endpoints.

The density has strictly decreasing log derivative in the interior. Find the mode and the two 99% crossings by bisection. Enclose each cumulative probability using lower and upper rectangle sums over equal subdivisions, including the mode in its own cell and bracketing a partial cell. Subdivide undecided endpoint rectangles. Count a box as a definite match only when **all** conditions pass everywhere. Report the remaining undecided area. The enclosures are mathematical bounds evaluated in double precision, without outward-rounded interval arithmetic.
