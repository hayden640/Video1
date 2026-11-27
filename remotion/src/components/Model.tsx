import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {GLTFLoader} from 'three-stdlib';

/**
 * Loads a GLB/GLTF exported from CAD (SolidWorks, Fusion, Onshape, FreeCAD → Blender → .glb).
 * Remotion waits for the file before rendering frames (delayRender).
 * Returns the top-level children so each CAD body can be animated separately.
 */
export const useCadModel = (src: string) => {
  const [handle] = useState(() => delayRender(`Loading ${src}`));
  const [parts, setParts] = useState<THREE.Object3D[] | null>(null);
  useEffect(() => {
    new GLTFLoader().load(
      staticFile(src),
      (gltf) => {
        const root = gltf.scene;
        // centre the model on the origin
        const box = new THREE.Box3().setFromObject(root);
        root.position.sub(box.getCenter(new THREE.Vector3()));
        root.updateMatrixWorld(true);
        const kids = root.children.length === 1 ? root.children[0].children : root.children;
        setParts(kids.length ? [...kids] : [root]);
        continueRender(handle);
      },
      undefined,
      (err) => {
        console.error(err);
        continueRender(handle);
      },
    );
  }, [src, handle]);
  return parts;
};

/** Explode direction for a CAD body: from the assembly centre out through the body's centre. */
export const explodeVector = (obj: THREE.Object3D) => {
  const c = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
  return c.lengthSq() < 1e-6 ? new THREE.Vector3(0, 1, 0) : c.normalize();
};
