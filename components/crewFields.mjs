// Legacy profiles combine introduction, invitation and an optional final link.
export function crewFields(body){
 const lines=(body||"").split(/\r?\n/);
 const last=lines.at(-1)||"";
 const resource=/^https:\/\/\S+$/.test(last)?lines.pop():"";
 return {bio:lines.shift()||"",invite:lines.join("\n"),resource};
}

// Keep the first line for the introduction even when only an invitation is entered.
export function crewBody(bio,invite,resource){
 const text=invite?bio+"\n"+invite:bio;
 return [text,resource].filter(Boolean).join("\n");
}
