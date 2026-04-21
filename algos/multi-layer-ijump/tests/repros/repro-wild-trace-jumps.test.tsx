import { MultilayerIjump } from "algos/multi-layer-ijump/MultilayerIjump"
import { test, expect } from "bun:test"

/**
 * Regression for https://github.com/tscircuit/autorouting/issues/92
 *
 * When `node.obstacleHit` was set, the overcome-distance branch of
 * `getNeighbors` used to emit neighbors at `overcomeDistance` AND additional
 * neighbors all the way to the far wall (or to `goalDistAlongTravelDir` for
 * an infinite wall distance). The far-wall neighbors produced visually wild,
 * out-of-the-way detours in the solved trace. This test anchors the fix by
 * asserting that routing around a small obstacle stays within a tight Y band.
 */
test("wild trace jumps do not occur when routing around a small obstacle", () => {
  const autorouter = new MultilayerIjump({
    input: {
      layerCount: 2,
      minTraceWidth: 0.1,
      obstacles: [
        {
          type: "rect",
          layers: ["top"],
          center: { x: 0, y: 0 },
          width: 1,
          height: 1,
          connectedTo: ["obstacle_net"],
        },
      ],
      connections: [
        {
          name: "trace1",
          pointsToConnect: [
            { x: -3, y: 0, layer: "top", layers: ["top"] },
            { x: 3, y: 0, layer: "top", layers: ["top"] },
          ],
        },
      ],
      bounds: { minX: -5, maxX: 5, minY: -5, maxY: 5 },
    } as any,
  })

  const solutions = autorouter.solveAndMapToTraces()
  expect(solutions).toHaveLength(1)

  const wirePoints = (solutions[0].route as Array<any>).filter(
    (p) => p.route_type === "wire",
  )
  const maxAbsY = Math.max(...wirePoints.map((p) => Math.abs(p.y)))

  // The obstacle is 1mm tall at y=0, so any sensible detour only needs to
  // deviate ~0.5mm (plus margin) off the centerline. A wild-jump regression
  // would push the trace far beyond that.
  expect(maxAbsY).toBeLessThan(2)
})
