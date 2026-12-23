export function el<T extends HTMLElement = HTMLElement>(id:string) {
  const node = document.getElementById(id);
  if (!node) throw new Error("Missing element " + id);
  return node as T;
}
export const heightPercent = (y:number) => Math.round(y*1000)/10+"%";
export const input = (id:string) => el<HTMLInputElement>(id);
export const button = (id:string) => el<HTMLButtonElement>(id);
export const pressed = (element:Element, on:boolean) => element.setAttribute("aria-pressed",String(on));
export function download(data: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href),1000);
}
