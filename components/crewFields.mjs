// Legacy profiles combine introduction, invitation and an optional final link.
export function crewFields(body){
 const lines=(body||"").split(/\r?\n/);
 const last=lines.at(-1)||"";
 const resource=/^https:\/\/\S+$/.test(last)?lines.pop():"";
 return {bio:lines.shift()||"",invite:lines.join("\n"),resource};
}
