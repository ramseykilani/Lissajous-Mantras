// These match the markers drawn beside the spine in both instruments.
// The name is the nearest label. A finer height is always available.
const regions=["Lower","Middle","Upper"];
const nodes=["Root","Sacral","Solar plexus","Heart","Throat","Third eye","Crown"];
const fine=["Pelvis","Belly","Chest","Jaw","Crown"];

export function mapLabels(resolution:number) {
  return resolution===3 ? regions : resolution===7 ? nodes : fine;
}

export function focusName(y:number,resolution:number) {
  const labels=mapLabels(resolution);
  return labels[Math.round(Math.max(0,Math.min(1,y))*(labels.length-1))];
}
