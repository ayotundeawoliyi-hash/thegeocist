Textures and fonts used by props.py (sprinklers, fire barrels, pump shed, valve, thermometers, hand warmer, camp, pickup).

Textures: Poly Haven (polyhaven.com), CC0 (public domain). 2k JPG maps in tex_props/: diffuse (`_diff`), OpenGL
normal (`_nor`, from `nor_gl`) and roughness (`_rough`).

- weathered_planks: the pump shed's back and side walls, fascia and shelf; darker tint for the thermometer boards,
  the crate slats and the pickup's bed floor
- rusty_corrugated_iron: the pump shed's tin roof
- rusty_metal_05: the rusty fire drums (and their sooty rim), the engine's rusty parts, and the rust that creeps up
  through the pickup's paint from the bottom
- rusty_painted_metal: every third fire drum (red painted), the pump volute and the red valve hand wheel
- green_metal_rust: the pump engine's painted iron and its flywheels
- rusty_metal_sheet: galvanised pipe (sprinkler risers, ground pipes, valve riser and gooseneck, shed pipework), tinted
- plywood: the orange-picking crates (table crate and the stack by the tailgate)
- dirty_concrete: the pump shed's floor pad, the well collar and the valve's concrete collar

Fonts: Inter (Rasmus Andersson), SIL Open Font License 1.1, from the system package
(/usr/share/fonts/opentype/inter): Inter ExtraBold and SemiBold for the thermometer numbers, °C and labels.

Everything else (flames, smoke, spray, mist, glass, plastics, paint, fabric, the warmer's crystal) is procedural
Blender nodes written in props.py.
