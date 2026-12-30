"""Shared layout for the ice-oranges short in Blender 4.0 (metres, Z up).
The camera mostly stands on the dirt LANE (y about -12..-7) looking +Y into the orchard.
The FARMER's grove is on -X (screen left from the lane), the NEIGHBOUR's grove on +X, split by a wire FENCE along x = 0."""
ROWS_F = [-4, -10, -16, -22, -28, -34]          # x of the farmer's tree rows (each row runs along +Y)
ROWS_N = [4, 10, 16, 22, 28, 34]                # x of the neighbour's tree rows
TREES_Y = [-4, 2, 8, 14, 20, 26, 32, 38]        # y of the trees along every row
FENCE_X = 0.0
LANE_Y = (-12.0, -7.0)                          # the dirt lane in front of the first trees, running along X
HERO_TREE = (-4.0, -4.0, 0.0)                   # the farmer's front tree, where the hero orange hangs
HERO_ORANGE = (-3.0, -5.0, 1.55)                # the hero orange (lane side of the hero tree, chest height)
NEIGH_TREE = (4.0, -4.0, 0.0)                   # the neighbour's front tree (mirror of the hero tree)
NEIGH_ORANGE = (3.0, -5.0, 1.55)
VALVE = (-2.2, -7.6, 0.0)                       # the farmer's sprinkler valve (a riser with a hand wheel) at the lane edge
PUMP = (-11.0, -11.0, 0.0)                      # the farmer's pump shed, lane side
BARRELS = [(3.0, -6.2, 0.0), (9.0, -6.2, 0.0), (15.0, -6.2, 0.0), (6.0, 0.0, 0.0), (12.0, 0.0, 0.0)]   # the neighbour's fire barrels between his trees
HOUSE_F = (-26.0, -22.0, 0.0)                   # the farmer's house across the lane
HOUSE_N = (24.0, -24.0, 0.0)                    # the neighbour's house
CHAIRS = [(7.0, -9.5, 0.0), (8.4, -9.9, 0.0), (9.8, -9.6, 0.0)]   # the friends' camp chairs on the lane, facing the farmer's grove
TRUCK = (13.0, -10.5, 0.0)
FIG_H = 1.75                                    # a standing figure is ~1.75 m (cards are scaled to this)
