export const accountIdPattern = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export function validCustomId(value:string) {
  return /^[a-zA-Z0-9_]{3,24}$/.test(value) && /[a-z0-9]/i.test(value);
}
export function nextEdit(stamp:string|null) {
  return stamp ? Date.parse(stamp)+30*86400000 : 0;
}
