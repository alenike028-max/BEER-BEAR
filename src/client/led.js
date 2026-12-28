/** Display a led verdi sul carrello: quanto vale quello che c'è sopra. */
import * as THREE from 'three';
export function led() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const box = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(.46, .19, .05), new THREE.MeshStandardMaterial({ color: '#17181a', roughness: .5, metalness: .4 })), scr = new THREE.Mesh(new THREE.PlaneGeometry(.42, .155), new THREE.MeshBasicMaterial({ map: tex })); body.userData.x = scr.userData.x = 1; scr.material.color.setScalar(1.5); scr.position.z = .027; body.castShadow = true; box.add(body, scr); box.position.set(0, .98, .56); box.rotation.x = -.5; let last = '';
  return { box, show(value, litres) {
    const k = value + ',' + litres; if (k === last) return; const up = last && +last.split(',')[0] < value; last = k; g.fillStyle = '#050a04'; g.fillRect(0, 0, 256, 96); g.textBaseline = 'middle'; g.shadowBlur = 14; g.shadowColor = g.fillStyle = '#b6ff3c'; g.font = '700 66px "Barlow Condensed", sans-serif'; g.textAlign = 'left'; g.fillText(`${value} €`, 14, 52); g.textAlign = 'right'; g.font = '600 36px "Barlow Condensed", sans-serif'; g.shadowColor = g.fillStyle = '#ffb02e'; if (litres) g.fillText(`${litres} l`, 244, 58); g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.32)'; for (let y = 0; y < 96; y += 4) g.fillRect(0, y, 256, 1.5); tex.needsUpdate = true; return up;
  }, drop() { tex.dispose(); body.geometry.dispose(); scr.geometry.dispose(); } };
}
