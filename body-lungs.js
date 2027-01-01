/* Original magnified teaching geometry, guided by NHLBI gas-exchange anatomy.
 * This illustrates air sacs and capillaries; it is not part of the scan atlas. */
(function () {
  "use strict";
  window.BodyLungDetail = {
    create(THREE) {
      const group = new THREE.Group();
      group.name = "Magnified air sacs (teaching model)";
      group.visible = false;
      const tissue = new THREE.Group();
      group.add(tissue);
      const pickables = [],
        moving = [],
        arrows = [],
        cells = [];
      const oxygen = 0x7edce5,
        carbon = 0xffcb78;
      const material = (color, extra = {}) =>
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(color).convertSRGBToLinear(),
          roughness: 0.58,
          side: THREE.DoubleSide,
          ...extra,
        });
      const wall = material(0xc9958d);
      const sacGeometry = new THREE.SphereGeometry(1, 32, 24);
      // Soft lobulation without a texture download. Shared smooth normals keep
      // curved surfaces readable at high magnification on phones.
      const soften = (geometry) => {
        const position = geometry.attributes.position;
        for (let i = 0; i < position.count; i++) {
          const v = new THREE.Vector3().fromBufferAttribute(position, i);
          v.multiplyScalar(
            1 +
              0.018 * Math.sin(v.x * 8) * Math.cos(v.y * 7) * Math.sin(v.z * 6),
          );
          position.setXYZ(i, v.x, v.y, v.z);
        }
        geometry.computeVertexNormals();
        return geometry;
      };
      soften(sacGeometry);
      const sacs = [
        [-0.59, 0.4, -0.33, 0.43],
        [0.56, 0.44, -0.35, 0.45],
        [-0.73, -0.1, -0.22, 0.4],
        [0.7, -0.09, -0.28, 0.42],
        [-0.49, -0.53, -0.27, 0.43],
        [0.48, -0.53, -0.31, 0.44],
        [0, -0.7, -0.35, 0.45],
        [0, 0.5, -0.55, 0.44],
      ];
      for (const [x, y, z, r] of sacs) {
        const mesh = new THREE.Mesh(sacGeometry, wall);
        mesh.position.set(x, y, z);
        mesh.scale.set(r, r * 1.04, r * 0.93);
        mesh.userData.lungDetail = "sac";
        tissue.add(mesh);
        pickables.push(mesh);
      }
      // Open a wedge in one enlarged sac so air and the thin wall can be seen.
      const cutGeometry = soften(
        new THREE.SphereGeometry(0.65, 48, 32, Math.PI / 2, Math.PI * 1.5),
      );
      const cut = new THREE.Mesh(cutGeometry, material(0xd7a69e));
      cut.position.set(0, -0.03, 0.22);
      cut.scale.set(1, 1.04, 1);
      cut.userData.lungDetail = "sac";
      tissue.add(cut);
      pickables.push(cut);
      const curve = (points) =>
        new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
      const tube = (path, r, mat, steps = 60) => {
        const mesh = new THREE.Mesh(
          new THREE.TubeGeometry(path, steps, r, 8, false),
          mat,
        );
        tissue.add(mesh);
        return mesh;
      };
      const airway = curve([
        [0, 1.27, -0.55],
        [0, 0.92, -0.48],
        [0, 0.51, -0.35],
        [0, 0.23, -0.17],
      ]);
      tube(airway, 0.105, material(0xe6ccb2));
      const bloodMaterial = material(0xa74c58, {
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
        roughness: 0.4,
      });
      const bloodPoints = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        bloodPoints.push([
          Math.cos(a) * 0.8,
          Math.sin(a) * 0.57 - 0.02,
          0.25 + Math.sin(a * 2) * 0.26,
        ]);
      }
      const blood = curve(bloodPoints);
      blood.closed = true;
      const vessel = tube(blood, 0.051, bloodMaterial, 96);
      vessel.userData.lungDetail = "blood";
      pickables.push(vessel);
      for (const elevation of [-0.3, 0.32]) {
        const points = [];
        for (let i = 0; i <= 32; i++) {
          const a = (i / 32) * Math.PI * 2;
          points.push([
            Math.cos(a) * 0.63,
            elevation + Math.sin(a) * 0.16,
            0.25 + Math.sin(a) * 0.49,
          ]);
        }
        tube(curve(points), 0.027, bloodMaterial, 64);
      }
      tube(
        curve([
          [-1.04, 0.65, -0.23],
          [-0.86, 0.3, 0.1],
          [-0.8, -0.02, 0.25],
        ]),
        0.058,
        bloodMaterial,
      );
      tube(
        curve([
          [0.8, -0.02, 0.25],
          [0.92, -0.37, 0.03],
          [1.04, -0.66, -0.22],
        ]),
        0.058,
        bloodMaterial,
      );
      // Biconcave red blood cells, sized to fit the illustrative vessel.
      const profile = [
        [0, 0.009],
        [0.024, 0.018],
        [0.044, 0.015],
        [0.05, 0],
        [0.044, -0.015],
        [0.024, -0.018],
        [0, -0.009],
      ].map((p) => new THREE.Vector2(...p));
      const cellGeometry = new THREE.LatheGeometry(profile, 24),
        cellMaterial = material(0xdc6468, { roughness: 0.42 });
      for (let i = 0; i < 6; i++) {
        const cell = new THREE.Mesh(cellGeometry, cellMaterial);
        cell.renderOrder = 3;
        tissue.add(cell);
        cells.push(cell);
      }
      const routes = [
        {
          color: oxygen,
          path: curve([
            [0, 1.27, -0.55],
            [0, 0.8, -0.45],
            [0, 0.27, -0.12],
            [-0.12, -0.07, 0.3],
          ]),
        },
        {
          color: oxygen,
          path: curve([
            [-0.2, 0.05, 0.3],
            [-0.46, 0.02, 0.46],
            [-0.66, -0.01, 0.46],
            [-0.8, -0.02, 0.25],
          ]),
        },
        {
          color: carbon,
          path: curve([
            [0.8, -0.02, 0.25],
            [0.62, 0.01, 0.46],
            [0.43, 0.07, 0.42],
            [0.16, 0.03, 0.32],
          ]),
        },
        {
          color: carbon,
          path: curve([
            [0.16, 0.03, 0.32],
            [0, 0.32, -0.12],
            [0, 0.8, -0.45],
            [0, 1.27, -0.55],
          ]),
        },
      ];
      const dotGeometry = new THREE.SphereGeometry(0.05, 12, 8);
      for (const [index, route] of routes.entries()) {
        const mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(route.color).convertSRGBToLinear(),
          transparent: true,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
        });
        for (let i = 0; i < 4; i++) {
          const dot = new THREE.Mesh(dotGeometry, mat);
          dot.visible = false;
          dot.renderOrder = 5;
          dot.userData.lungDetail = "gas";
          tissue.add(dot);
          moving.push({ dot, index, offset: i * 0.13 });
        }
        const at = route.path.getPoint(0.8),
          direction = route.path.getTangent(0.8);
        const arrow = new THREE.ArrowHelper(
          direction,
          at,
          0.2,
          route.color,
          0.1,
          0.065,
        );
        arrow.visible = false;
        for (const material of [arrow.line.material, arrow.cone.material]) {
          material.transparent = true;
          material.depthTest = false;
          material.depthWrite = false;
          material.toneMapped = false;
          material.color.convertSRGBToLinear();
        }
        arrow.line.renderOrder = arrow.cone.renderOrder = 6;
        tissue.add(arrow);
        arrows.push(arrow);
      }
      let phase = -1,
        fromScale = 1;
      const show = (step, p = 1) => {
        phase = step;
        const e = 1 - (1 - p) ** 3,
          target = step === 0 || step === 1 ? 1.05 : 1;
        tissue.scale.setScalar(THREE.MathUtils.lerp(fromScale, target, e));
        const active =
          step === 0 ? [0] : step === 1 ? [1, 2] : step === 2 ? [3] : [];
        moving.forEach(({ dot, index, offset }) => {
          const t = p - offset;
          dot.visible =
            active.includes(index) &&
            (p === 1 ? offset === 0 : t >= 0 && t <= 1);
          if (dot.visible)
            dot.position.copy(routes[index].path.getPoint(p === 1 ? 0.95 : t));
        });
        arrows.forEach((arrow, i) => (arrow.visible = active.includes(i)));
        cells.forEach((cell, i) => {
          const t = (i / 6 + (p < 1 ? p * 0.12 : 0.12)) % 1;
          cell.position.copy(blood.getPoint(t));
          cell.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            blood.getTangent(t).normalize(),
          );
        });
      };
      const reset = () => {
        fromScale = 1;
        tissue.scale.setScalar(1);
        show(-1);
        phase = -1;
      };
      reset();
      return {
        group,
        pickables,
        size: new THREE.Vector3(2.4, 2.65, 1.6),
        begin(step) {
          fromScale = tissue.scale.x;
          moving.forEach(({ dot }) => (dot.visible = false));
          phase = step;
        },
        update: show,
        reset,
        get state() {
          return {
            step: phase,
            scale: tissue.scale.x,
            gasDots: moving.filter(({ dot }) => dot.visible).length,
          };
        },
      };
    },
  };
})();
